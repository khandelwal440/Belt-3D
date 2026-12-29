import * as THREE from 'three';
import { makeBottle } from './bottle.js';

const $ = (s, e = document) => e.querySelector(s);
const canvas = $('#bottle'), scenes = [...document.querySelectorAll('.scene')], places = scenes.map(s => $('.place', s));
const endPanel = $('.end'), bar = $('.bar'), main = $('main'), LAST = scenes.length - 1;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };

/* ---------- backgrounds: one Belt purple by default; add ?colour to the address to see them in full colour ---------- */
const COLOUR = new URLSearchParams(location.search).has('colour');
if (COLOUR) for (const el of document.querySelectorAll('.place')) for (const a of ['src', 'poster', 'data-src'])
  if (el.hasAttribute(a)) el.setAttribute(a, el.getAttribute(a).replace('mono/', ''));

/* ---------- page state: runs with or without WebGL ---------- */
let target = 0, s = 0, mx = 0, my = 0, px = 0, py = 0;
const readScroll = () => { target = clamp(scrollY / Math.max(1, main.offsetHeight - innerHeight)) * LAST; }; // max: the page can load while its window has no size
addEventListener('scroll', readScroll, { passive: true });
addEventListener('resize', readScroll);
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
const step = v => { const i = Math.min(LAST - 1, Math.floor(v)); return i + ease((v - i - .22) / .56); }; // rest on each place, travel between

function film(el, on, near) { // load a clip just before it is needed, and play it only while it shows
  if (el.tagName !== 'VIDEO' || calm) return;
  if (near && !el.src) el.src = el.dataset.src;
  if (on && el.src && el.paused) el.play().catch(() => {}); else if (!on && !el.paused) el.pause();
}
function page(v) {
  scenes.forEach((el, i) => {
    const p = i ? clamp(v - i + 1) : 1, on = p > 0 && v - i < 1;
    if (i) el.style.clipPath = p >= 1 ? 'none' : `inset(0 ${(50 - p * 50).toFixed(3)}%)`;
    el.style.visibility = on ? 'visible' : 'hidden';
    places[i].style.transform = `translate3d(${(-px * 1.6).toFixed(3)}%,${(-py * 1.2).toFixed(3)}%,0) scale(${(1 + clamp(1 - p) * .16 + clamp(v - i) * .1).toFixed(4)})`;
    film(places[i], on, i - v < 1.05 && v - i < 1);
  });
  const end = v > LAST - .28;
  endPanel.classList.toggle('show', end); bar.classList.toggle('away', end);
  next.classList.toggle('last', end); ring.style.strokeDashoffset = (1 - s / LAST).toFixed(4);
}

/* ---------- keep-scrolling button, footer film, contact card ---------- */
const next = $('.next'), ring = $('.fill', next), foot = $('.foot'), footFilm = $('.place', foot), card = $('#card');
next.addEventListener('click', () => {
  const to = Math.floor(target + .3) + 1, top = to > LAST ? document.body.scrollHeight : to / LAST * (main.offsetHeight - innerHeight);
  scrollTo({ top, behavior: calm ? 'auto' : 'smooth' });
});
new IntersectionObserver(([e]) => film(footFilm, e.isIntersecting, true), { rootMargin: '60% 0px' }).observe(foot);
new IntersectionObserver(([e]) => next.classList.toggle('away', e.isIntersecting), { rootMargin: '0px 0px -18% 0px' }).observe(foot);
$('#reach').addEventListener('click', () => card.showModal());
card.addEventListener('click', e => { if (e.target === card) { const r = card.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) card.close(); } });

readScroll(); s = target;

let draw3d = null, last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, .1); last = now;
  s = calm ? target : mix(s, target, 1 - Math.exp(-dt * 7));
  if (!calm) { px = mix(px, mx, 1 - Math.exp(-dt * 4)); py = mix(py, my, 1 - Math.exp(-dt * 4)); }
  const v = step(s); page(v);
  draw3d?.(v, dt, now / 1000);
}
requestAnimationFrame(loop);

/* ---------- the bottle ---------- */
const LIGHT = [ // key and rim colours taken from each background
  { key: '#ffe9c4', rim: '#3f8dff', k: 2.9, r: 6, env: .8 },
  { key: '#fff6e2', rim: '#cfe6ff', k: 2.6, r: 2.5, env: .85 },
  { key: '#ffeccf', rim: '#ffb27a', k: 2.8, r: 3.5, env: .8 },
  { key: '#fff0ea', rim: '#ff2f7d', k: 2.7, r: 6, env: .7 },
  { key: '#ffefdc', rim: '#ff2f55', k: 2.7, r: 4, env: .55 },
].map(l => COLOUR ? l : { ...l, key: '#fff3dc', rim: '#b48aff', r: l.r * .8 }).map(l => ({ ...l, key: new THREE.Color(l.key), rim: new THREE.Color(l.rim) }));

async function start() {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), FOV = 26, D = 5 / Math.tan(FOV * Math.PI / 360);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60); camera.position.z = D;
  const key = new THREE.DirectionalLight(), rim = new THREE.DirectionalLight(), rim2 = new THREE.DirectionalLight();
  key.position.set(-3, 5, 8); rim.position.set(8, 2, -5); rim2.position.set(-8, 0, -6); scene.add(key, rim, rim2);

  // Reflections come from each background, plus two tall softboxes for a clean product highlight.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envs = await Promise.all(['hands', 'track', 'sunset', 'friends', 'rain-env'].map(async n => {
    const img = new Image(); img.src = `assets/${n}.jpg`; await img.decode();
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d');
    c.drawImage(img, 0, 0, 512, 512); c.translate(1024, 0); c.scale(-1, 1); c.drawImage(img, 0, 0, 512, 512); c.setTransform(1, 0, 0, 1, 0, 0);
    if (!COLOUR) { c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, 1024, 512); c.globalCompositeOperation = 'source-over'; } // neutral reflections keep the yellow clean
    c.filter = 'blur(7px)'; c.fillStyle = '#fff'; c.fillRect(120, 70, 46, 330); c.fillRect(395, 110, 22, 260); c.fillRect(640, 60, 60, 300);
    const t = new THREE.CanvasTexture(cv); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const e = pmrem.fromEquirectangular(t).texture; t.dispose(); return e;
  }));
  const b = await makeBottle({ small, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  scene.add(b.root);

  let W = 10, tall = false;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); W = 10 * camera.aspect; tall = camera.aspect < .8;
  };
  new ResizeObserver(resize).observe(canvas); resize();

  const poses = () => tall ? [
    { x: 0, y: .75, z: -.98, k: Math.min(1, W * .94 / 10.2) },
    { x: 0, y: -.1, z: 0, k: Math.min(.82, W * .74 / 4.5) },
    { x: 0, y: -.1, z: .17, k: Math.min(.8, W * .7 / 4.5) },
    { x: 0, y: -.1, z: -.22, k: Math.min(.82, W * .7 / 4.5) },
    { x: 0, y: 2.2, z: -.16, k: Math.min(.43, W * .5 / 4.5) },
  ] : [
    { x: 0, y: 1.15, z: -1.4, k: Math.min(1.2, W * .86 / 9.4) },
    { x: 0, y: -.1, z: 0, k: .9 },
    { x: -W * .16, y: -.1, z: .16, k: .9 },
    { x: W * .14, y: 0, z: -.24, k: .92 },
    { x: W * .25, y: -.1, z: -.14, k: Math.min(.86, W * .3 / 4.5) },
  ];

  /* turning */
  let yaw = 0, vel = 0, drag = null, idle = 0, tilt = -1.4, envNow = -1;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const d = ((e.clientX - drag.x) * Math.cos(tilt) - (e.clientY - drag.y) * Math.sin(tilt)) * .011;
    drag = { x: e.clientX, y: e.clientY }; yaw += d; vel = clamp(d * 60, -9, 9); idle = 0;
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, () => { drag = null; });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { vel = k * 4; idle = 0; e.preventDefault(); } });

  const c1 = new THREE.Color(), TURN = Math.PI * 2;
  draw3d = (v, dt, t) => {
    const i = Math.min(LAST - 1, Math.floor(v)), f = v - i, P = poses(), at = n => mix(P[i][n], P[i + 1][n], f);
    tilt = at('z');
    b.root.position.set(at('x') + px * .25, at('y') + (calm ? 0 : Math.sin(t * 1.1) * .07), 0);
    b.root.scale.setScalar(at('k')); b.root.rotation.set(py * .1, 0, tilt);
    if (!drag) {
      yaw += vel * dt; vel *= Math.exp(-dt * 2.6); idle += dt;
      if (idle > 2.5) yaw = mix(yaw, Math.round(yaw / TURN) * TURN, 1 - Math.exp(-dt * 2.2)); // settle with the name facing you
    }
    b.spin.rotation.y = yaw + v * TURN + px * .35 + (calm ? 0 : Math.sin(t * .6) * .1);

    const near = Math.round(v), L = LIGHT[i], K = LIGHT[i + 1];
    if (near !== envNow) { scene.environment = envs[near]; envNow = near; }
    scene.environmentIntensity = mix(L.env, K.env, f);
    key.color.copy(L.key).lerp(K.key, f); key.intensity = mix(L.k, K.k, f);
    rim.color.copy(c1.copy(L.rim).lerp(K.rim, f)); rim2.color.copy(rim.color); rim.intensity = rim2.intensity = mix(L.r, K.r, f);
    renderer.render(scene, camera);
  };
  canvas.classList.add('ready');
}
start().catch(err => { console.error('3D bottle unavailable:', err); document.body.classList.add('flat'); });