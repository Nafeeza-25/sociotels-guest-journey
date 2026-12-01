/**
 * Motion helpers.
 *
 * Library: Motion (motion.dev, the library formerly called Framer Motion), loaded from
 * vendor/motion.js. The app is plain JavaScript, so it uses Motion's framework-free `animate()`
 * API; the React-only features (layoutId, AnimatePresence) don't apply here. Page changes and
 * the card-to-detail photo transition use the browser's View Transitions API, which is built for
 * exactly that and needs no library.
 *
 * Every helper is a no-op when the user prefers reduced motion or if Motion failed to load,
 * so animation can never block the interface. Durations stay in the 150–350ms range.
 */
const M = window.Motion;
const mq = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => mq.matches || !M;
const EASE = [0.2, 0.7, 0.2, 1];

/** Fade + rise a set of elements in sequence (lists, step content). */
export function reveal(els, { y = 8, delay = 0, stagger = 0.035 } = {}) {
  const list = [...(els.length !== undefined ? els : [els])].filter(Boolean);
  if (!list.length || reduced()) return;
  M.animate(list, { opacity: [0, 1], y: [y, 0] }, { duration: 0.28, ease: EASE, delay: M.stagger(stagger, { startDelay: delay }) });
}

/** Popovers, dialogs, toasts: quick scale/fade in. */
export function popIn(el, { x = 0, y = 6, scale = 0.98 } = {}) {
  if (!el || reduced()) return;
  M.animate(el, { opacity: [0, 1], x: [x, 0], y: [y, 0], scale: [scale, 1] }, { duration: 0.24, ease: EASE });
}

export function popOut(el, done, { x = 0 } = {}) {
  if (!el) return done && done();
  if (reduced()) { done && done(); return; }
  M.animate(el, { opacity: [1, 0], x: [0, x], y: [0, 4] }, { duration: 0.18, ease: EASE }).then(() => done && done());
}

/** Small confirmation pulse on something that just changed (e.g. a price). */
export function pulse(el) {
  if (!el || reduced()) return;
  M.animate(el, { scale: [1, 1.04, 1] }, { duration: 0.3, ease: EASE });
}

/** Count a number up/down so price changes are noticeable but calm. */
export function tweenNumber(el, from, to, format) {
  if (!el) return;
  if (reduced() || from === to || from == null) { el.textContent = format(to); return; }
  M.animate(from, to, { duration: 0.35, ease: EASE, onUpdate: (v) => { el.textContent = format(Math.round(v)); } });
}

/**
 * Run a DOM update inside a view transition when supported (page changes, shared photo).
 * Returns a promise that resolves once the update has actually run (it is async in a transition).
 */
export function withTransition(update) {
  if (!document.startViewTransition || mq.matches || document.hidden) { update(); return Promise.resolve(); }
  return document.startViewTransition(update).updateCallbackDone.catch(() => {});
}
