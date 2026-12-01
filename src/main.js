/**
 * App shell + hash router.
 *
 * Hash URLs (#/stay/natura) let the prototype run on any static host with no server setup.
 * Each page module exports:
 *   render(ctx)      → HTML for the page (reads state, returns markup)
 *   mount(root, ctx) → optional; wires the page's events, may return a cleanup function
 *   title(ctx)       → optional document title
 *   skeleton()       → optional placeholder shown briefly while "loading" (results, property)
 * ctx = { params, query, go(hash), refresh() }. refresh() re-renders in place (no transition).
 *
 * Page changes run inside a View Transition (when the browser supports it and motion is allowed),
 * so pages crossfade and a result card's photo morphs into the property page's hero photo.
 */
import { html, $ } from './core/html.js';
import { header, footer, demoGuide } from './ui/components.js';
import { openDialog, confirmDialog } from './ui/overlay.js';
import { withTransition, reveal } from './ui/motion.js';
import { resetAll } from './store.js';

import * as home from './pages/home.js';
import * as stays from './pages/stays.js';
import * as property from './pages/property.js';
import * as room from './pages/room.js';
import * as guest from './pages/guest.js';
import * as review from './pages/review.js';
import * as pay from './pages/pay.js';
import * as booked from './pages/booked.js';
import * as trips from './pages/trips.js';
import * as trip from './pages/trip.js';
import * as host from './pages/host.js';
import * as workations from './pages/workations.js';
import * as faq from './pages/faq.js';
import * as policies from './pages/policies.js';
import * as contact from './pages/contact.js';
import * as notFound from './pages/not-found.js';

const ROUTES = [
  [/^$/, home, 'home'],
  [/^stays$/, stays, 'stays'],
  [/^workations$/, workations, 'workations'],
  [/^stay\/([\w-]+)$/, property, 'stays', ['id']],
  [/^book\/room$/, room, 'stays'],
  [/^book\/guest$/, guest, 'stays'],
  [/^book\/review$/, review, 'stays'],
  [/^book\/pay$/, pay, 'stays'],
  [/^trips$/, trips, 'trips'],
  [/^trips\/([\w-]+)\/booked$/, booked, 'trips', ['ref']],
  [/^trips\/([\w-]+)$/, trip, 'trips', ['ref']],
  [/^host$/, host, 'host'],
  [/^faq$/, faq, ''],
  [/^policies$/, policies, ''],
  [/^contact$/, contact, ''],
];

let cleanup = null;
let lastPath = null;
let skelTimer = null;
let renderToken = 0;
const SKELETON_MS = 280; // simulated network time so loading states are visible in the demo

function parse() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const query = Object.fromEntries(new URLSearchParams(qs));
  for (const [re, page, nav, names = []] of ROUTES) {
    const m = path.match(re);
    if (m) return { page, nav, path, query, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
  }
  return { page: notFound, nav: '', path, query, params: {} };
}

export function go(hash) {
  if (location.hash === hash) render(true);
  else location.hash = hash;
}

/** A selector that finds "the same" control after a re-render (data attributes, then name/value, then id). */
const FOCUS_ATTRS = ['data-unit', 'data-switch', 'data-split', 'data-k', 'data-d', 'data-type', 'data-purpose', 'data-amen', 'data-women', 'data-compare', 'data-method', 'data-check'];
function focusKey(el) {
  if (!el || el === document.body || !el.closest('#main')) return null;
  const parts = FOCUS_ATTRS.filter((a) => el.hasAttribute(a)).map((a) => `[${a}="${CSS.escape(el.getAttribute(a))}"]`);
  if (parts.length) return el.tagName.toLowerCase() + parts.join('');
  if (el.name) return `[name="${CSS.escape(el.name)}"]${el.type === 'radio' ? `[value="${CSS.escape(el.value)}"]` : ''}`;
  return el.id ? `#${CSS.escape(el.id)}` : null;
}

function paint(route, ctx, body) {
  if (cleanup) { cleanup(); cleanup = null; }
  $('#app').innerHTML = String(html`${header(route.nav)}<main id="main" tabindex="-1">${body}</main>${footer()}`);
}

function renderPage(route, ctx) {
  let body;
  try { body = route.page.render(ctx); } catch (err) {
    console.error(err);
    body = html`<section class="container page"><div class="empty"><span class="empty__icon">!</span><h2>Something went wrong</h2><p>${err.message}</p><div class="row"><a class="btn" href="#/">Back to home</a></div></div></section>`;
  }
  paint(route, ctx, body);
  const main = $('#main');
  try { cleanup = (route.page.mount && route.page.mount(main, ctx)) || null; } catch (err) { console.error(err); }
  reveal(main.querySelectorAll('[data-reveal]'));
  document.title = (route.page.title ? route.page.title(ctx) + ' · ' : '') + 'Sociotels';
  return main;
}

function render(inPlace) {
  clearTimeout(skelTimer);
  const route = parse();
  const ctx = { params: route.params, query: route.query, go, refresh: () => render(true) };
  const changed = route.path !== lastPath;
  const first = lastPath === null;
  lastPath = route.path;
  const transition = first ? (fn) => { fn(); return Promise.resolve(); } : withTransition; // no crossfade on first load
  const y = window.scrollY;

  if (inPlace && !changed) {
    const key = focusKey(document.activeElement);
    renderPage(route, ctx);
    window.scrollTo(0, y);
    // put keyboard focus back on the same control after re-rendering
    if (key) { const el = document.querySelector(key); if (el && !el.disabled) el.focus({ preventScroll: true }); }
    return;
  }

  const finish = (main) => {
    window.scrollTo(0, 0);
    const h1 = main.querySelector('h1');
    if (h1 && document.activeElement !== document.body) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  };
  const token = ++renderToken; // ignore stale work if the guest navigates again quickly
  if (route.page.skeleton) {
    transition(() => { if (token === renderToken) { paint(route, ctx, route.page.skeleton(ctx)); window.scrollTo(0, 0); } })
      .then(() => {
        if (token !== renderToken) return;
        skelTimer = setTimeout(() => { if (token !== renderToken) return; const main = renderPage(route, ctx); finish(main); }, SKELETON_MS);
      });
  } else {
    transition(() => { if (token === renderToken) { const main = renderPage(route, ctx); finish(main); } });
  }
}

/* controls present on every page */
document.addEventListener('click', async (e) => {
  if (e.target.closest('[data-guide]')) { openDialog(demoGuide(), { label: 'Demo guide', side: true, sheet: false }); return; }
  if (e.target.closest('[data-reset]')) {
    const ok = await confirmDialog({ title: 'Reset demo data?', body: 'This removes the bookings, messages and reviews you created and restores the sample trips.', yes: 'Reset', danger: true });
    if (ok) resetAll();
  }
});
window.addEventListener('scroll', () => { const h = $('[data-header]'); if (h) h.classList.toggle('is-scrolled', window.scrollY > 4); }, { passive: true });
window.addEventListener('hashchange', () => render(false));
render(false);
