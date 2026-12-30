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
card.addEventListener('click', e => { if (e.target === card) { const r = card.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) card.close(); } });
