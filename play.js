// Catch the smiles: candies fall, the open Belt bottle catches them, each catch sends up a smile.
// Until someone presses Play, the bottle plays by itself so the idea is clear without reading.
import { $, calm } from './site.js';

const box = $('.play'), cv = $('canvas', box), c = cv.getContext('2d'), ask = $('.ask', box), btn = $('button', ask);
const [count, clock] = box.querySelectorAll('.score b');
const ROUND = 30, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const load = async src => { const i = new Image(); i.src = src; await i.decode(); return i; };

let W = 0, H = 0, BW = 0, BH = 0, top = 0, U = 0, F = 0; // bottle size, height of its mouth, candy length, smile size
let x = 0, vx = 0, want = null, keys = 0, candies = [], smiles = [], playing = false, left = 0, got = 0, wait = 0, lastX = .5, seen = false, prev = 0;
let best = 0; try { best = +localStorage.getItem('belt-best') || 0; } catch {}

function size() {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
  const d = Math.min(devicePixelRatio, 2); cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0);
  x = W ? x / W * w : w / 2; W = w; H = h; BH = clamp(Math.min(H * .42, W * .7), 190, 420); BW = BH * 548 / 1112; top = H - BH * .94 + BH * .037; F = clamp(BW * .37, 40, 72); U = clamp(BW * .17, 21, 34);
  if (calm && !playing && open) draw();
}
function candy(hex, light, dark) { // one sugar-coated seed, drawn once
  const s = document.createElement('canvas'); s.width = 160; s.height = 92; const g = s.getContext('2d');
  const f = g.createRadialGradient(62, 26, 4, 80, 46, 84); f.addColorStop(0, light); f.addColorStop(.35, hex); f.addColorStop(1, dark);
  g.fillStyle = f; g.beginPath(); g.ellipse(80, 46, 76, 42, 0, 0, 7); g.fill();
  g.filter = 'blur(3px)'; g.fillStyle = 'rgb(255 255 255/.75)'; g.beginPath(); g.ellipse(58, 24, 22, 7, -.22, 0, 7); g.fill(); return s;
}
const KINDS = [candy('#f7d50f', '#fff6a0', '#b88400'), candy('#c08bb5', '#f3d9ee', '#6f3a68')];
let open = null, face = null;

function drop(p) {
  const big = playing && Math.random() < .09, reach = .5; // never too far from the last one to get there
  lastX = clamp(lastX + rnd(-reach, reach), .08, .92);
  candies.push({ x: lastX * W, y: -U, v: H * (playing ? .4 + .42 * p : .24) * rnd(.92, 1.1), a: rnd(0, 6), s: rnd(-3, 3), k: Math.random() < .55 ? 0 : 1, big, in: 0 });
}
function smile(sx, sy, big) { smiles.push({ x: sx, y: sy, vx: rnd(-40, 40), vy: -H * rnd(.34, .48), t: 0, r: F * (big ? 1 : .8), w: rnd(0, 6), life: rnd(1.3, 1.8) }); }

function step(dt) {
  const p = playing ? 1 - left / ROUND : 0;
  if (playing) {
    left -= dt; clock.textContent = Math.max(0, Math.ceil(left));
    if (left <= 0) return finish();
  }
  wait -= dt; if (wait <= 0 && !(playing && left < 1)) { drop(p); wait = playing ? .62 - .32 * p : 1.1; }
  if (!playing) { // demo: head for the lowest candy still above the mouth
    const n = candies.filter(k => !k.in && k.y < top).sort((a, b) => b.y - a.y)[0]; want = n ? n.x : W / 2;
  }
  if (keys) want = clamp(x + keys * W * .12, 0, W);
  const old = x, m = BW * .42;
  if (want !== null) x += (clamp(want, m, W - m) - x) * (1 - Math.exp(-dt * (playing ? 18 : 4)));
  vx += ((x - old) / dt - vx) * (1 - Math.exp(-dt * 12));
  for (const k of candies) {
    if (k.in) { k.in += dt; k.y += k.v * dt; k.x += (x - k.x) * .3; continue; }
    const y0 = k.y; k.y += k.v * dt; k.a += k.s * dt;
    if (y0 < top && k.y >= top && Math.abs(k.x - x) < BW * .46) {
      k.in = dt; const n = k.big ? 3 : 1; for (let i = 0; i < n; i++) smile(x + rnd(-1, 1) * F * .4 * (n - 1), top - F * .4, k.big);
      if (playing) { got += n; count.textContent = got; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8); }
    }
  }
  candies = candies.filter(k => k.y < H + U * 2 && k.in < .16);
  for (const s of smiles) { s.t += dt; s.vy *= Math.exp(-dt * .9); s.x += (s.vx + Math.sin(s.t * 5 + s.w) * 30) * dt; s.y += s.vy * dt; }
  smiles = smiles.filter(s => s.t < s.life);
}
const ONE = [[0, 0, 0]], THREE = [[-.5, .1, .5], [.45, -.32, -.6], [.35, .5, .2]]; // a bunch of three gives three smiles
function bean(k) { // slim little seeds, the size they are next to a real bottle
  c.save(); c.translate(k.x, k.y); c.rotate(k.a);
  (k.big ? THREE : ONE).forEach(([a, b, r], i) => { c.save(); c.translate(a * U, b * U); c.rotate(r); c.drawImage(KINDS[(k.k + i) % 2], -U / 2, -U * .24, U, U * .48); c.restore(); });
  c.restore();
}
function draw() {
  c.clearRect(0, 0, W, H);
  for (const k of candies) if (!k.in) bean(k);
  c.save(); c.translate(x, top); c.rotate(clamp(-vx / W * .07, -.12, .12)); c.translate(-x, -top); // leans about its mouth, so the mouth is always where it catches
  c.drawImage(open, x - BW / 2, H - BH * .94, BW, BH);
  c.beginPath(); c.rect(0, 0, W, top); c.ellipse(x, top, BW * .322, BH * .031, 0, 0, 7); c.clip(); // a caught candy sinks behind the front of the rim
  for (const k of candies) if (k.in) bean(k);
  c.restore();
  for (const s of smiles) {
    const pop = Math.min(1, s.t * 6), r = s.r * (pop * (1.7 - .7 * pop)); c.globalAlpha = clamp((s.life - s.t) * 3, 0, 1);
    c.save(); c.translate(s.x, s.y); c.rotate(Math.sin(s.t * 4 + s.w) * .2); c.drawImage(face, -r, -r, r * 2, r * 2); c.restore();
  }
  c.globalAlpha = 1;
}
function loop(now) {
  if (!seen) return; requestAnimationFrame(loop);
  const dt = clamp((now - prev) / 1000, .001, .05); prev = now; step(dt); draw();
}
const run = () => { prev = performance.now(); requestAnimationFrame(loop); };

function begin() {
  scrollTo({ top: box.offsetTop, behavior: calm ? 'auto' : 'smooth' });
  playing = true; left = ROUND; got = 0; wait = .5; candies = []; smiles = []; want = null; keys = 0; count.textContent = 0; clock.textContent = ROUND;
  box.classList.add('on'); btn.blur(); if (calm && !seen) { seen = true; run(); }
}
function finish() {
  playing = false; keys = 0; box.classList.remove('on'); candies = []; wait = 2.5;
  const record = got > best; if (record) { best = got; try { localStorage.setItem('belt-best', best); } catch {} }
  $('h2', ask).textContent = `${got} ${got === 1 ? 'smile' : 'smiles'}`;
  $('p', ask).textContent = record ? 'Your best so far.' : `Your best is ${best}.`;
  btn.textContent = 'Play again';
  if (!calm) for (let i = 0; i < Math.min(got, 45); i++) { smile(rnd(0, W), H + rnd(0, H * .4), false); smiles.at(-1).vy *= rnd(1.6, 2.4); smiles.at(-1).life = rnd(2, 3.2); }
}
const follow = e => { if (playing) want = e.clientX - box.getBoundingClientRect().left; };
box.addEventListener('pointermove', follow); cv.addEventListener('pointerdown', follow);
addEventListener('keydown', e => {
  if (!playing) return; const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (k) { keys = k; e.preventDefault(); } else if (e.key === 'Escape') finish();
});
addEventListener('keyup', e => { if (e.key === 'ArrowLeft' && keys < 0 || e.key === 'ArrowRight' && keys > 0) { keys = 0; want = null; } });
btn.addEventListener('click', begin);

new IntersectionObserver(async ([e]) => { // fetch the pictures just before they are needed
  if (!e.isIntersecting || open) return; [open, face] = await Promise.all([load('assets/bottle-open.webp'), load('assets/smile.svg')]);
  size(); new ResizeObserver(size).observe(box);
  new IntersectionObserver(([v]) => { // off screen, everything waits, the clock too
    const on = v.isIntersecting && (!calm || playing); if (on && !seen) { seen = true; run(); } else if (!on) seen = false;
  }, { threshold: .15 }).observe(box);
}, { rootMargin: '100% 0px' }).observe(box);
