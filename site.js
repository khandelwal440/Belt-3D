// Shared by every page: background films, the footer and the contact card.
export const $ = (s, e = document) => e.querySelector(s);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* backgrounds are one Belt purple by default; add ?colour to the address to see them in full colour */
export const COLOUR = new URLSearchParams(location.search).has('colour');
if (COLOUR) for (const el of document.querySelectorAll('.place')) for (const a of ['src', 'poster', 'data-src'])
  if (el.hasAttribute(a)) el.setAttribute(a, el.getAttribute(a).replace('mono/', ''));

export function film(el, on, near) { // load a clip just before it is needed, and play it only while it shows
  if (el.tagName !== 'VIDEO' || calm) return;
  if (near && !el.src) el.src = el.dataset.src;
  if (on && el.src && el.paused) el.play().catch(() => {}); else if (!on && !el.paused) el.pause();
}
for (const box of document.querySelectorAll('.foot,.top'))
  new IntersectionObserver(([e]) => film($('.place', box), e.isIntersecting, true), { rootMargin: '60% 0px' }).observe(box);

const card = $('#card');
$('#reach').addEventListener('click', () => card.showModal());
const shutOutside = d => d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });
shutOutside(card);
const rounds = $('#rounds');
$('#invest').addEventListener('click', () => rounds.showModal());
shutOutside(rounds);

/* Behind the scenes (About page only) plays in a popup; YouTube is only contacted once it is opened */
const scenes = $('#scenes'), reel = document.createElement('dialog');
reel.id = 'reel'; reel.setAttribute('aria-label', 'Behind the scenes');
reel.innerHTML = '<form method="dialog"><button class="shut" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></form><div></div>';
document.body.append(reel); shutOutside(reel);
if (scenes) scenes.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return; // a deliberate new tab still works
  e.preventDefault();
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${new URL(scenes.href).searchParams.get('v')}?autoplay=1&playsinline=1&rel=0`;
  f.title = 'Behind the scenes video'; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('div', reel).replaceChildren(f); reel.showModal();
});
reel.addEventListener('close', () => $('div', reel).replaceChildren()); // stops the sound
