/**
 * SEARCH BAR: Where · Dates · Guests & rooms.
 *  - Where: a combobox of destinations. It also understands a described trip
 *    ("quiet place in Kerala to work for 3 weeks under 2000") and offers to apply it.
 *  - Dates: a range calendar (two months on wide screens, one on phones), keyboard navigable.
 *  - Guests: adults, children and rooms with occupancy limits.
 * Edits go to a working copy and are committed on Search, so closing a popover never loses data.
 */
import { html, $, $$ } from '../core/html.js';
import { addDays, nightsBetween, parseISO, toISO, fmtDay } from '../core/dates.js';
import { plural } from '../core/format.js';
import { icon } from './icons.js';
import { popIn } from './motion.js';
import { state, save, setParty, TODAY } from '../store.js';
import { PROPERTIES } from '../data/catalog.js';
import { parseTrip, describeTrip } from '../domain/intent.js';
import { partyLabel } from '../domain/occupancy.js';

export const destLabel = (d) => (!d ? 'Anywhere' : d === 'beach' ? 'Anywhere by the sea' : d === 'Kerala' ? 'All of Kerala' : d);

const PLACES = [
  { value: '', label: 'Anywhere', sub: 'All six houses' },
  ...[...new Set(PROPERTIES.map((p) => p.city))].map((c) => ({ value: c, label: c, sub: PROPERTIES.find((p) => p.city === c).region })),
  { value: 'Kerala', label: 'All of Kerala', sub: 'Varkala and Kochi' },
  { value: 'beach', label: 'Anywhere by the sea', sub: 'Goa and Varkala' },
];

const datesLabel = (ci, co) => `${fmtDay(ci)} – ${fmtDay(co)} · ${plural(nightsBetween(ci, co), 'night')}`;

export function searchBar({ compact = false, noWhere = false, label = 'Search' } = {}) {
  const s = state.search;
  return html`<form class="sb ${compact ? 'sb--compact' : ''} ${noWhere ? 'sb--stacked' : ''}" data-sb novalidate role="search" aria-label="${noWhere ? 'Change dates and guests' : 'Search stays'}">
    ${noWhere ? html`<input type="hidden" name="where" value="">` : html`<div class="sb__field sb__where">
      <label for="sb-where" class="sb__label">Where</label>
      <input id="sb-where" class="sb__input" name="where" value="${s.text || (s.dest ? destLabel(s.dest) : '')}" placeholder="Search a place, or describe your trip" autocomplete="off"
        role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sb-list">
      <ul id="sb-list" class="sb__list popover" role="listbox" aria-label="Destinations" hidden></ul>
    </div>`}
    <button type="button" class="sb__field sb__btn" data-open="dates" aria-haspopup="dialog" aria-expanded="false">
      <span class="sb__label">Dates</span><span class="sb__value" data-v="dates">${datesLabel(s.checkIn, s.checkOut)}</span>
    </button>
    <button type="button" class="sb__field sb__btn" data-open="guests" aria-haspopup="dialog" aria-expanded="false">
      <span class="sb__label">Guests</span><span class="sb__value" data-v="guests">${partyLabel(s)}</span>
    </button>
    <button class="btn ${compact || noWhere ? '' : 'btn--lg'} sb__go" type="submit">${noWhere ? '' : icon('search')}<span>${label}</span></button>
    <div class="sb__pop popover" data-pop hidden></div>
  </form>`;
}

/* ---------------- calendar ---------------- */
const WD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
function monthGrid(first, w) {
  const d0 = parseISO(first);
  const title = d0.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const lead = (d0.getDay() + 6) % 7;
  const days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(html`<span></span>`);
  for (let n = 1; n <= days; n++) {
    const iso = toISO(new Date(d0.getFullYear(), d0.getMonth(), n));
    const past = iso < TODAY;
    const start = iso === w.checkIn, end = iso === w.checkOut;
    const inRange = w.checkOut && iso > w.checkIn && iso < w.checkOut;
    const label = parseISO(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    cells.push(html`<button type="button" class="cal__d ${start ? 'is-start' : ''} ${end ? 'is-end' : ''} ${inRange ? 'is-in' : ''} ${iso === TODAY ? 'is-today' : ''}"
      data-date="${iso}" ${past ? 'disabled' : ''} aria-pressed="${start || end}" aria-label="${label}${start ? ', check-in' : end ? ', check-out' : ''}" tabindex="${start ? 0 : -1}">${n}</button>`);
  }
  return html`<div class="cal__m"><p class="cal__t">${title}</p><div class="cal__wd" aria-hidden="true">${WD.map((d) => html`<span>${d}</span>`)}</div><div class="cal__g">${cells}</div></div>`;
}
function calendar(w, view) {
  const next = toISO(new Date(parseISO(view).getFullYear(), parseISO(view).getMonth() + 1, 1));
  const n = w.checkOut ? nightsBetween(w.checkIn, w.checkOut) : 0;
  const canBack = view > TODAY.slice(0, 7) + '-01';
  return html`<div class="cal" role="group" aria-label="Choose dates">
    <div class="cal__nav"><button type="button" class="icon-btn" data-cal="-1" aria-label="Previous month" ${canBack ? '' : 'disabled'}>${icon('left')}</button>
      <p class="small muted" aria-live="polite">${w.checkOut ? `${fmtDay(w.checkIn)} → ${fmtDay(w.checkOut)} · ${plural(n, 'night')}` : `Check-in ${fmtDay(w.checkIn)} · now pick check-out`}</p>
      <button type="button" class="icon-btn" data-cal="1" aria-label="Next month">${icon('right')}</button></div>
    <div class="cal__months">${monthGrid(view, w)}<div class="cal__second">${monthGrid(next, w)}</div></div>
    <div class="cal__foot"><span class="xsmall muted">${n >= 28 ? 'Monthly rate applies (−20%)' : n >= 7 ? 'Weekly rate applies (−8%)' : 'Stay 7+ nights for the weekly rate'}</span>
      <button type="button" class="btn btn--sm" data-done ${w.checkOut ? '' : 'disabled'}>Done</button></div>
  </div>`;
}

/* ---------------- guests ---------------- */
function counter(key, label, sub, value, min, max) {
  return html`<div class="counter"><div class="counter__label"><strong>${label}</strong><span>${sub}</span></div>
    <div class="counter__ctl"><button type="button" data-step="${key}" data-d="-1" aria-label="Fewer ${label.toLowerCase()}" ${value <= min ? 'disabled' : ''}>${icon('minus')}</button>
    <output aria-live="polite" aria-label="${label}">${value}</output>
    <button type="button" data-step="${key}" data-d="1" aria-label="More ${label.toLowerCase()}" ${value >= max ? 'disabled' : ''}>${icon('plus')}</button></div></div>`;
}
function guests(w) {
  return html`<div class="guests" role="group" aria-label="Guests and rooms">
    ${counter('adults', 'Adults', 'Age 18+', w.adults, 1, 8)}
    ${counter('children', 'Children', 'Age 0–17', w.children, 0, 4)}
    ${counter('rooms', 'Rooms', 'Dorm beds are counted per adult', w.rooms, 1, Math.min(4, w.adults))}
    ${w.children ? html`<p class="note small">${icon('info')}<span>Dorms are adults-only, so we’ll show private rooms for your group.</span></p>` : ''}
    <div class="cal__foot"><span></span><button type="button" class="btn btn--sm" data-done>Done</button></div>
  </div>`;
}

/* ---------------- behaviour ---------------- */
export function bindSearchBar(root, { onSearch }) {
  const form = $('[data-sb]', root);
  if (!form) return () => {};
  const s = state.search;
  const w = { ...s, purposes: [...s.purposes] };       // working copy
  const pop = $('[data-pop]', form);
  const input = form.where, list = $('#sb-list', form) || document.createElement('ul');
  const hasWhere = input.type !== 'hidden';
  let open = null, view = w.checkIn.slice(0, 7) + '-01', active = -1, opts = [];

  const sync = () => {
    $('[data-v="dates"]', form).textContent = w.checkOut ? datesLabel(w.checkIn, w.checkOut) : `${fmtDay(w.checkIn)} – add check-out`;
    $('[data-v="guests"]', form).textContent = partyLabel(w);
  };
  const close = () => {
    if (!open) return;
    pop.hidden = true; pop.innerHTML = '';
    const b = $(`[data-open="${open}"]`, form);
    b.setAttribute('aria-expanded', 'false');
    if (pop.contains(document.activeElement) || document.activeElement === document.body) b.focus();
    open = null;
  };
  const show = (kind, focusDay = true) => {
    closeList();
    open = kind;
    $$('[data-open]', form).forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.open === kind)));
    pop.className = `sb__pop popover sb__pop--${kind}`;
    pop.innerHTML = String(kind === 'dates' ? calendar(w, view) : guests(w));
    pop.hidden = false;
    popIn(pop);
    if (focusDay) (pop.querySelector('.cal__d[tabindex="0"]') || pop.querySelector('.cal__d:not([disabled])') || pop.querySelector('button:not([disabled])')).focus({ preventScroll: true });
  };
  const rerender = (focusSel) => {
    pop.innerHTML = String(open === 'dates' ? calendar(w, view) : guests(w));
    if (focusSel) { const el = pop.querySelector(focusSel); if (el) el.focus({ preventScroll: true }); }
    sync();
  };

  $$('[data-open]', form).forEach((b) => b.addEventListener('click', () => (open === b.dataset.open ? close() : show(b.dataset.open))));

  pop.addEventListener('click', (e) => {
    const t = e.target;
    const day = t.closest('.cal__d');
    if (day && !day.disabled) {
      const d = day.dataset.date;
      if (!w.checkOut || d <= w.checkIn) { w.checkIn = d; w.checkOut = null; }
      else if (nightsBetween(w.checkIn, d) > 90) { w.checkOut = addDays(w.checkIn, 90); }
      else w.checkOut = d;
      rerender(`[data-date="${d}"]`);
      return;
    }
    const nav = t.closest('[data-cal]');
    if (nav) {
      const v = parseISO(view);
      view = toISO(new Date(v.getFullYear(), v.getMonth() + Number(nav.dataset.cal), 1));
      rerender(`[data-cal="${nav.dataset.cal}"]`);
      return;
    }
    const step = t.closest('[data-step]');
    if (step) {
      const k = step.dataset.step;
      w[k] += Number(step.dataset.d);
      w.rooms = Math.min(w.rooms, w.adults);
      w.guests = w.adults + w.children;
      rerender(`[data-step="${k}"][data-d="${step.dataset.d}"]:not(:disabled)`) ;
      if (document.activeElement === document.body) pop.querySelector(`[data-step="${k}"]:not(:disabled)`)?.focus();
      return;
    }
    if (t.closest('[data-done]')) close();
  });

  // arrow keys move between days (roving tabindex)
  pop.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
    const day = e.target.closest('.cal__d');
    if (!day) return;
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!move) return;
    e.preventDefault();
    const target = addDays(day.dataset.date, move);
    if (target < TODAY) return;
    let el = pop.querySelector(`[data-date="${target}"]`);
    if (!el) { const v = parseISO(view); view = toISO(new Date(v.getFullYear(), v.getMonth() + (move > 0 ? 1 : -1), 1)); rerender(); el = pop.querySelector(`[data-date="${target}"]`); }
    if (el) { pop.querySelectorAll('.cal__d').forEach((d) => d.setAttribute('tabindex', '-1')); el.setAttribute('tabindex', '0'); el.focus(); }
  });

  const onDoc = (e) => { if (open && !form.contains(e.target)) close(); if (!form.contains(e.target)) closeList(); };
  document.addEventListener('click', onDoc, true);

  /* ---- where combobox ---- */
  function options(text) {
    const q = text.trim().toLowerCase();
    const out = [];
    const parsed = q.length > 3 ? parseTrip(text, TODAY) : null;
    const extra = parsed && (parsed.nights || parsed.budget || parsed.purposes.length || parsed.guests || parsed.women || parsed.checkIn);
    if (extra) out.push({ kind: 'trip', parsed, label: 'Use this trip', sub: describeTrip(parsed).map((b) => b.label).join(' · ') });
    const matches = PLACES.filter((p) => !q || extra || p.label.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q));
    for (const p of (extra && parsed.dest ? PLACES.filter((x) => x.value === parsed.dest) : matches)) out.push({ kind: 'place', ...p });
    return out;
  }
  function renderList() {
    opts = options(input.value === destLabel(w.dest) ? '' : input.value);
    list.innerHTML = String(html`${opts.map((o, i) => html`<li id="sb-opt-${i}" role="option" aria-selected="${i === active}" data-i="${i}" class="${o.kind === 'trip' ? 'is-trip' : ''}">
      ${icon(o.kind === 'trip' ? 'sparkle' : 'pin')}<span><strong>${o.label}</strong><small>${o.sub}</small></span></li>`)}`);
    list.hidden = !opts.length;
    input.setAttribute('aria-expanded', String(!list.hidden));
    input.setAttribute('aria-activedescendant', active >= 0 ? `sb-opt-${active}` : '');
  }
  function closeList() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; }
  function choose(o) {
    if (o.kind === 'place') { w.dest = o.value; w.text = ''; input.value = destLabel(o.value); }
    else applyParsed(o.parsed, input.value);
    closeList(); sync();
  }
  function applyParsed(p, text) {
    w.text = text.trim();
    if (p.dest) w.dest = p.dest;
    if (p.checkIn) w.checkIn = p.checkIn;
    if (p.nights) w.checkOut = addDays(w.checkIn, Math.min(90, p.nights));
    if (p.guests) { w.adults = p.guests; w.rooms = Math.min(w.rooms, w.adults); }
    if (p.budget) w.budget = p.budget;
    if (p.purposes.length) w.purposes = p.purposes;
    if (p.women) w.women = true;
    w.guests = w.adults + w.children;
  }
  if (hasWhere) input.addEventListener('focus', () => { close(); active = -1; renderList(); popIn(list); input.select(); });
  if (hasWhere) input.addEventListener('input', () => { active = opts.length && options(input.value)[0]?.kind === 'trip' ? 0 : -1; renderList(); });
  if (hasWhere) input.addEventListener('keydown', (e) => {
    if (list.hidden && e.key === 'ArrowDown') { renderList(); return; }
    if (e.key === 'ArrowDown') { active = Math.min(opts.length - 1, active + 1); renderList(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); renderList(); e.preventDefault(); }
    else if (e.key === 'Enter' && !list.hidden && active >= 0) { e.preventDefault(); choose(opts[active]); $('[data-open="dates"]', form).focus(); }
    else if (e.key === 'Escape') closeList();
  });
  list.addEventListener('mousedown', (e) => e.preventDefault());
  list.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) { choose(opts[Number(li.dataset.i)]); $('[data-open="dates"]', form).focus(); } });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    close(); closeList();
    // free text that wasn't picked from the list: try to understand it
    const typed = hasWhere ? input.value.trim() : destLabel(w.dest);
    if (typed && typed !== destLabel(w.dest) && typed !== w.text) {
      const p = parseTrip(typed, TODAY);
      if (p.dest || p.nights || p.purposes.length || p.budget) applyParsed(p, typed);
      else { const hit = PLACES.find((x) => x.label.toLowerCase().startsWith(typed.toLowerCase())); if (hit) { w.dest = hit.value; w.text = ''; } }
    }
    if (hasWhere && !typed) { w.dest = ''; w.text = ''; }
    if (!w.checkOut) { show('dates'); return; }
    Object.assign(s, { text: w.text, dest: w.dest, checkIn: w.checkIn, checkOut: w.checkOut, budget: w.budget, purposes: w.purposes, women: w.women });
    setParty(w);
    if (s.budget) state.filters.maxPrice = Math.max(400, Math.min(4000, Math.ceil(s.budget / 100) * 100));
    save();
    onSearch();
  });
  return () => document.removeEventListener('click', onDoc, true);
}
