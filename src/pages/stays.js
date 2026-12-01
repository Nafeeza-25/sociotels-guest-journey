/**
 * RESULTS: ranked by fit for this trip, each card with the all-in nightly price AND the stay
 * total. Filters live in a sidebar on desktop and a bottom sheet on phones. Empty results
 * suggest the smallest change that would find something.
 */
import { html, $, $$ } from '../core/html.js';
import { inr, plural } from '../core/format.js';
import { nightsBetween, fmtRange } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { resultCard, empty, ratingFor, offerFor, skelCard } from '../ui/components.js';
import { searchBar, bindSearchBar } from '../ui/search.js';
import { openDialog, toast } from '../ui/overlay.js';
import { state, save } from '../store.js';
import { PROPERTIES, AMENITY_LABELS, getProperty } from '../data/catalog.js';
import { inventory } from '../api.js';
import { matchesDest, PURPOSES } from '../domain/intent.js';
import { fitFor } from '../domain/fit.js';
import { unitsNeeded, partyLabel } from '../domain/occupancy.js';
import { whosAround } from '../domain/community.js';

export const title = () => 'Stays';

/** Run the search. Pure apart from reading state; returns ranked results. */
export function search(s = state.search, f = state.filters) {
  const nights = nightsBetween(s.checkIn, s.checkOut);
  const results = PROPERTIES.filter((p) => matchesDest(p, s.dest)).map((p) => {
    const rooms = inventory.roomAvailability(p, s.checkIn, s.checkOut)
      .filter(({ room }) => (f.type === 'any' || room.type === f.type) && room.price <= f.maxPrice && (!s.women || room.women || room.type === 'private'));
    // a room type is bookable if it can host the party and enough units are free
    const bookable = rooms.filter(({ room, free }) => { const n = unitsNeeded(room, s); return n && free.length >= n; });
    const offers = bookable.map(({ room, free }) => ({ room, free, offer: offerFor(room, s) })).sort((a, b) => a.offer.q.total - b.offer.q.total);
    const best = offers[0] || null;
    // when nothing is bookable, say why: price filter, group size, or genuinely full
    let reason = '';
    if (!best) {
      const all = inventory.roomAvailability(p, s.checkIn, s.checkOut);
      const fitsParty = all.filter(({ room }) => unitsNeeded(room, s));
      const freeForParty = fitsParty.filter(({ room, free }) => free.length >= unitsNeeded(room, s));
      reason = !fitsParty.length ? 'No rooms suit your group size' : freeForParty.length ? 'Available above your filters' : 'Full for these dates';
    }
    return { property: p, rooms, fit: fitFor(p, { ...s, nights }, bookable), offer: best && best.offer, freeCount: best ? best.free.length : 0, reason };
  }).filter((r) => r.rooms.length && f.amen.every((a) => r.property.amenities.includes(a)));

  const by = {
    fit: (a, b) => b.fit.score - a.fit.score,
    price: (a, b) => (a.offer ? a.offer.perNight : 1e9) - (b.offer ? b.offer.perNight : 1e9),
    rating: (a, b) => ratingFor(b.property).avg - ratingFor(a.property).avg,
  };
  results.sort(by[f.sort] || by.fit);
  results.sort((a, b) => (!a.offer) - (!b.offer)); // full properties last
  return { results, nights };
}

const activeFilters = (f) => (f.type !== 'any') + (f.maxPrice < 4000) + f.amen.length;

function filtersForm(f) {
  return html`<form class="filters" data-filters>
    <fieldset><legend class="field__label">Stay type</legend><div class="segmented" role="group">
      ${[['any', 'All'], ['dorm', 'Dorm beds'], ['private', 'Private']].map(([v, l]) => html`<button type="button" data-type="${v}" aria-pressed="${f.type === v}">${l}</button>`)}</div></fieldset>
    <label class="field"><span class="field__label">Max nightly rate <span class="num" data-max>${inr(f.maxPrice)}</span></span>
      <input class="range" type="range" min="400" max="4000" step="100" value="${f.maxPrice}" data-maxprice style="--p:${((f.maxPrice - 400) / 3600) * 100}%"></label>
    <fieldset><legend class="field__label">Must have</legend><div class="stack-2">
      ${['wifi', 'monitor', 'ac', 'drop', 'coffee'].map((a) => html`<label class="check"><input type="checkbox" data-amen="${a}" ${f.amen.includes(a) ? 'checked' : ''}>${AMENITY_LABELS[a]}</label>`)}</div></fieldset>
    ${activeFilters(f) ? html`<button type="button" class="link" data-clear>Clear filters</button>` : ''}
  </form>`;
}

export function skeleton() {
  return html`<section class="container page"><div class="skel" style="height:64px;border-radius:16px;margin-bottom:24px"></div>
    <div class="results-layout"><div class="filters-col"><div class="skel" style="height:260px;border-radius:16px"></div></div><div class="results">${[1, 2, 3].map(skelCard)}</div></div></section>`;
}

export function render({ query }) {
  const s = state.search;
  if (query.dest !== undefined) { s.dest = query.dest; s.text = ''; save(); history.replaceState(null, '', '#/stays'); }
  const f = state.filters;
  const { results, nights } = search();
  const n = activeFilters(f);

  return html`<section class="container page">
    <div class="results-bar">${searchBar({ compact: true })}</div>

    <div class="results-head">
      <div><h1 class="h-page">${!s.dest ? 'All stays' : s.dest === 'beach' ? 'Stays by the sea' : `Stays in ${s.dest}`}</h1>
        <p class="small muted">${fmtRange(s.checkIn, s.checkOut)} · ${plural(nights, 'night')} · ${partyLabel(s)}${nights >= 7 ? ` · ${nights >= 28 ? 'monthly' : 'weekly'} rate included` : ''}</p></div>
      <div class="row">
        <button class="btn btn--secondary btn--sm only-mobile" data-open-filters>${icon('filter', 'icon-sm')} Filters${n ? ` (${n})` : ''}</button>
        <label class="sort"><span class="sr">Sort by</span><select class="input input--sm" data-sort>
          ${[['fit', 'Best for your trip'], ['price', 'Lowest price'], ['rating', 'Top rated']].map(([v, l]) => html`<option value="${v}" ${f.sort === v ? 'selected' : ''}>${l}</option>`)}</select></label>
      </div>
    </div>

    <div class="trip-style" role="group" aria-label="Trip style">
      ${Object.entries(PURPOSES).map(([k, p]) => html`<button class="chip" data-purpose="${k}" aria-pressed="${s.purposes.includes(k)}">${icon(p.icon)}${p.label}</button>`)}
      <button class="chip" data-women aria-pressed="${s.women}">${icon('shield')}Women-only options</button>
      ${s.budget ? html`<button class="chip is-on" data-clear-budget aria-label="Remove budget limit">Under ${inr(s.budget)} ${icon('x', 'icon-sm')}</button>` : ''}
    </div>

    <div class="results-layout">
      <aside class="filters-col" aria-label="Filters"><div class="card card--pad sticky-col">${filtersForm(f)}</div></aside>
      <div class="results" aria-live="polite">
        <p class="small muted">${plural(results.length, 'stay')}${f.sort === 'fit' && results.length > 1 ? ', best match first' : ''}</p>
        ${results.length ? results.map((r) => html`<div data-reveal>${resultCard({ ...r, nights, compare: state.compare.includes(r.property.id) })}</div>`) : noResults()}
      </div>
    </div>

    ${state.compare.length ? html`<div class="compare-tray" role="region" aria-label="Compare">
      <span class="small">${icon('compare', 'icon-sm')} ${state.compare.map((id) => getProperty(id).short).join(' · ')}</span>
      <div class="row"><button class="btn btn--quiet btn--sm" data-compare-clear>Clear</button><button class="btn btn--sm" data-compare-open ${state.compare.length < 2 ? 'disabled' : ''}>${state.compare.length < 2 ? 'Add one more' : `Compare ${state.compare.length}`}</button></div>
    </div>` : ''}
  </section>`;
}

function noResults() {
  const s = state.search, f = state.filters;
  const tips = [];
  if (s.dest) tips.push(html`<button class="btn btn--sm" data-fix="dest">Search everywhere</button>`);
  if (f.maxPrice < 4000) tips.push(html`<button class="btn btn--sm btn--secondary" data-fix="price">Remove price limit</button>`);
  if (s.children) tips.push(html`<button class="btn btn--sm btn--secondary" data-fix="type">Show private rooms</button>`);
  if (s.women) tips.push(html`<button class="btn btn--sm btn--secondary" data-fix="women">Include mixed dorms</button>`);
  if (f.amen.length) tips.push(html`<button class="btn btn--sm btn--secondary" data-clear>Clear filters</button>`);
  return empty('search', 'Nothing matches all of that', 'Try one of these. Each keeps the rest of your search as it is.', tips);
}

function compareTable() {
  const s = state.search;
  const nights = nightsBetween(s.checkIn, s.checkOut);
  const rows = state.compare.map((id) => search().results.find((r) => r.property.id === id) || { property: getProperty(id) });
  const lines = [
    ['Price per night', (r) => (r.offer ? inr(r.offer.perNight) : 'Full')],
    [`Total, ${plural(nights, 'night')}`, (r) => (r.offer ? inr(r.offer.q.total) : '—')],
    ['Rating', (r) => `${ratingFor(r.property).avg} (${ratingFor(r.property).n})`],
    ['Area', (r) => `${r.property.area}, ${r.property.city}`],
    ['Wi-Fi', (r) => `${r.property.work.wifi} Mbps`],
    ['Female-only dorm', (r) => (r.property.rooms.some((x) => x.women) ? 'Yes' : 'No')],
    ['Guests that week', (r) => String(whosAround(r.property, s.checkIn, s.checkOut).people)],
    ['Check-in / out', (r) => `${r.property.checkIn} / ${r.property.checkOut}`],
  ];
  return html`<h2>Compare stays</h2><p class="small muted">${fmtRange(s.checkIn, s.checkOut)} · ${partyLabel(s)} · prices include taxes</p>
    <div class="table-wrap"><table class="cmp"><thead><tr><th scope="col"><span class="sr">Detail</span></th>${rows.map((r) => html`<th scope="col">${r.property.short}</th>`)}</tr></thead>
    <tbody>${lines.map(([l, fn]) => html`<tr><th scope="row">${l}</th>${rows.map((r) => html`<td>${fn(r)}</td>`)}</tr>`)}
    <tr><th></th>${rows.map((r) => html`<td><a class="btn btn--sm" href="#/stay/${r.property.id}" data-close>View</a></td>`)}</tr></tbody></table></div>`;
}

function bindFilters(scope, refresh) {
  const f = state.filters;
  $$('[data-type]', scope).forEach((b) => b.addEventListener('click', () => { f.type = b.dataset.type; save(); refresh(); }));
  const r = $('[data-maxprice]', scope);
  if (r) {
    let t;
    r.addEventListener('input', () => {
      $('[data-max]', scope).textContent = inr(r.value);
      r.style.setProperty('--p', `${((r.value - 400) / 3600) * 100}%`);
      clearTimeout(t); t = setTimeout(() => { f.maxPrice = Number(r.value); save(); refresh(); }, 250);
    });
  }
  $$('[data-amen]', scope).forEach((c) => c.addEventListener('change', () => { f.amen = c.checked ? [...f.amen, c.dataset.amen] : f.amen.filter((a) => a !== c.dataset.amen); save(); refresh(); }));
  $$('[data-clear]', scope).forEach((b) => b.addEventListener('click', () => { Object.assign(f, { type: 'any', maxPrice: 4000, amen: [] }); save(); refresh(); }));
}

export function mount(root, { refresh }) {
  const off = bindSearchBar(root, { onSearch: refresh });
  const s = state.search, f = state.filters;
  bindFilters($('.filters-col', root), refresh);

  root.addEventListener('click', (e) => {
    const t = e.target;
    const purpose = t.closest('[data-purpose]');
    if (purpose) { const k = purpose.dataset.purpose; s.purposes = s.purposes.includes(k) ? s.purposes.filter((x) => x !== k) : [...s.purposes, k]; save(); refresh(); return; }
    if (t.closest('[data-women]')) { s.women = !s.women; save(); refresh(); return; }
    if (t.closest('[data-clear-budget]')) { s.budget = null; f.maxPrice = 4000; save(); refresh(); return; }
    const fix = t.closest('[data-fix]');
    if (fix) {
      ({ dest: () => { s.dest = ''; s.text = ''; }, price: () => { f.maxPrice = 4000; }, type: () => { f.type = 'private'; }, women: () => { s.women = false; } })[fix.dataset.fix]();
      save(); refresh(); return;
    }
    if (t.closest('[data-open-filters]')) {
      const d = openDialog(html`<h2>Filters</h2><div data-sheet>${filtersForm(f)}</div><button class="btn btn--block" data-close style="margin-top:24px">Show results</button>`, { label: 'Filters', onClose: refresh });
      const rebind = () => { const box = $('[data-sheet]', d); box.innerHTML = String(filtersForm(f)); bindFilters(box, rebind); };
      bindFilters($('[data-sheet]', d), rebind);
      return;
    }
    if (t.closest('[data-compare-clear]')) { state.compare = []; save(); refresh(); return; }
    if (t.closest('[data-compare-open]')) openDialog(compareTable(), { label: 'Compare stays', wide: true });
  });
  $('[data-sort]', root).addEventListener('change', (e) => { f.sort = e.target.value; save(); refresh(); });
  root.addEventListener('change', (e) => {
    const c = e.target.closest('[data-compare]');
    if (!c) return;
    if (c.checked) {
      if (state.compare.length >= 3) { c.checked = false; toast('You can compare up to 3 stays.', 'info'); return; }
      state.compare.push(c.dataset.compare);
    } else state.compare = state.compare.filter((x) => x !== c.dataset.compare);
    save(); refresh();
  });
  return off;
}
