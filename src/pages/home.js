/**
 * HOME: one job, start a search. A full-width photo, the search bar, and then just enough
 * to build trust: where we are, why booking direct is better, and how long stays get cheaper.
 */
import { html, $ } from '../core/html.js';
import { inr, plural } from '../core/format.js';
import { icon } from '../ui/icons.js';
import { photo } from '../ui/photo.js';
import { searchBar, bindSearchBar } from '../ui/search.js';
import { tweenNumber } from '../ui/motion.js';
import { PROPERTIES, getProperty } from '../data/catalog.js';
import { roomCharge, effectiveNightly, TAX_RATE } from '../domain/pricing.js';

export const title = () => 'Community stays across India';

export function render() {
  return html`
  <section class="hero">
    <div class="hero__media">${photo('v-shore', { ratio: 'wide', sizes: '100vw', eager: true, alt: 'Palm trees along the shore below the cliffs at Varkala, Kerala' })}</div>
    <div class="container hero__in">
      <div class="hero__copy" data-reveal>
        <h1 class="display hero__title">Come for three nights.<br>Stay for the people.</h1>
        <p class="hero__lede">Six community stays across India. Pick your exact bed, see the full price upfront, and extend in one tap.</p>
      </div>
      ${searchBar()}
    </div>
  </section>

  <section class="container band" data-reveal>
    <div class="band__head"><h2>Where to next</h2><a class="link link--plain" href="#/stays">All stays</a></div>
    <div class="dests">${PROPERTIES.map((p) => html`<a class="dest" href="#/stays?dest=${encodeURIComponent(p.city)}">
      ${photo(p.dest, { ratio: '1x1', sizes: '(max-width: 640px) 45vw, 180px' })}<span class="dest__name">${p.city}</span><span class="dest__sub">${p.region}</span></a>`)}</div>
  </section>

  <section class="container band" data-reveal>
    <div class="values">
      ${[
        ['card', 'One price, all in', 'The price you see on the first screen includes every tax. No booking or convenience fee, ever.'],
        ['bed', 'Your exact bed', 'Choose the bunk or room on a map, and see how long it stays free in case you want to stay longer.'],
        ['refresh', 'Extend in a tap', 'Loving it? We check your bed instantly and offer alternatives if it’s taken.'],
      ].map(([ic, t, d]) => html`<div class="value"><span class="value__ic">${icon(ic)}</span><h3>${t}</h3><p>${d}</p></div>`)}
    </div>
  </section>

  <section class="container band" data-reveal>
    <div class="calc card">
      <div class="calc__copy"><h2>Staying longer costs less</h2><p class="muted">Prices drop automatically at 7 and 28 nights. Drag to see a bed at ${getProperty('natura').short}.</p></div>
      <div class="calc__ui">
        <div class="calc__out">
          <div><span class="xsmall muted">Nights</span><strong class="num" data-n>14</strong></div>
          <div><span class="xsmall muted">Per night</span><strong class="num" data-rate>${inr(effectiveNightly(650, 14))}</strong></div>
          <div><span class="xsmall muted">Total</span><strong class="num" data-total>${inr(Math.round(roomCharge(650, 1, 14).net * (1 + TAX_RATE)))}</strong></div>
        </div>
        <input class="calc__range" type="range" min="1" max="60" value="14" aria-label="Number of nights" style="--p:${(13 / 59) * 100}%">
        <div class="calc__marks" aria-hidden="true"><span style="left:${(6 / 59) * 100}%">7 · weekly −8%</span><span style="left:${(27 / 59) * 100}%">28 · monthly −20%</span></div>
      </div>
    </div>
  </section>`;
}

export function mount(root, { go }) {
  const off = bindSearchBar(root, { onSearch: () => go('#/stays') });
  const range = $('.calc__range', root);
  let lastTotal = Math.round(roomCharge(650, 1, 14).net * (1 + TAX_RATE));
  range.addEventListener('input', () => {
    const n = Number(range.value);
    const total = Math.round(roomCharge(650, 1, n).net * (1 + TAX_RATE));
    range.style.setProperty('--p', `${((n - 1) / 59) * 100}%`);
    $('[data-n]', root).textContent = n;
    $('[data-rate]', root).textContent = inr(effectiveNightly(650, n));
    tweenNumber($('[data-total]', root), lastTotal, total, inr);
    lastTotal = total;
    range.setAttribute('aria-valuetext', `${plural(n, 'night')}, ${inr(effectiveNightly(650, n))} per night`);
  });
  return off;
}
