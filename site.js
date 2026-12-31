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

/* Seed round: Web3Forms emails each request to the inbox its access key belongs to (the key is public by design).
   Until a key is set, the request opens in the visitor's own email app instead. */
const seed = $('#seed'), deck = $('#deck'), INVEST = 'sarvesh@bhujbalfoods.com', KEY = '47ff5c44-35a1-44c9-b256-2e73efa61eec';
$('#seed-open').addEventListener('click', () => seed.showModal());
shutOutside(seed);
deck.addEventListener('submit', async e => {
  e.preventDefault();
  const from = $('#deck-email').value.trim(), say = t => { $('[role=status]', deck).textContent = t; }, send = $('.buy', deck);
  if (send.disabled) return;
  if (!KEY) {
    location.href = `mailto:${INVEST}?subject=${encodeURIComponent('Belt seed round: pitch deck request')}&body=${encodeURIComponent(`Please send me the Belt pitch deck.\n\nMy email: ${from}`)}`;
    say(`Press send in your email app to finish. If it did not open, write to ${INVEST}.`);
    return;
  }
  send.disabled = true; say('Sending...');
  try {
    const r = await fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: KEY, subject: 'New investor interest in Belt', from_name: 'Belt website', email: from, message: 'This person has shown interest in investing in Belt and asked for the pitch deck. Reply to this email to reach them.', botcheck: $('[name=botcheck]', deck).checked })
    });
    if (!r.ok || !(await r.json()).success) throw 0;
    deck.reset(); say('Thank you! We will get back to you soon.');
  } catch { say(`That did not go through. Please write to ${INVEST}.`); }
  send.disabled = false;
});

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
