/**
 * Responsive photo: AVIF first, WebP fallback, three widths, fixed 3:2 intrinsic size
 * (width/height set, so no layout shift), lazy-loaded unless marked eager, with a tiny
 * blurred preview behind it until the real image has loaded. Cropping per use (4:3 cards,
 * 16:9 hero, square thumbs) is done with CSS object-fit on the wrapper's aspect ratio.
 */
import { html, raw, esc } from '../core/html.js';
import { PHOTOS } from '../data/photos.js';

const base = (key) => `assets/photos/${key}`;

/**
 * photo(key, { ratio: '4x3' | '3x2' | '1x1' | 'wide', sizes, eager, alt, cls, vt })
 * vt = view-transition-name, used to morph a card photo into the detail-page hero.
 */
export function photo(key, { ratio = '4x3', sizes = '(max-width: 640px) 100vw, 50vw', eager = false, alt, cls = '', vt = '' } = {}) {
  const p = PHOTOS[key];
  if (!p) return html`<div class="ph ph--${ratio} ${cls}" role="img" aria-label="Photo coming soon"></div>`;
  const b = base(key);
  const style = `--blur:url(${p.blur})${vt ? `;view-transition-name:${vt}` : ''}`;
  return html`<picture class="ph ph--${ratio} ${cls}" style="${raw(esc(style))}">
    <source type="image/avif" srcset="${b}-480.avif 480w, ${b}-960.avif 960w, ${b}-1600.avif 1600w" sizes="${sizes}">
    <source type="image/webp" srcset="${b}-480.webp 480w, ${b}-960.webp 960w" sizes="${sizes}">
    <img src="${b}-960.webp" width="960" height="640" alt="${alt ?? p.alt}" ${raw(eager ? 'fetchpriority="high"' : 'loading="lazy"')} decoding="async" onload="this.parentNode.classList.add('is-loaded')" onerror="this.parentNode.classList.add('is-loaded')">
  </picture>`;
}

export const photoMeta = (key) => PHOTOS[key];
