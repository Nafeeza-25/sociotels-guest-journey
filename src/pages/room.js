/**
 * STEP 1 · ROOM
 * Exact bed or room, who sleeps where (with occupancy limits), meal plan and cancellation terms.
 * The summary shows the running total at every change; the bed map keeps the "keep horizon"
 * (how long each bed stays free after checkout) so a guest whose plans may grow can choose well.
 */
import { html, $, $$ } from '../core/html.js';
import { inr, plural } from '../core/format.js';
import { nightsBetween, addDays, fmtDay, fmtRange } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { stepper, summary, mobileBar, empty, backLink, priceLines } from '../ui/components.js';
import { searchBar, bindSearchBar } from '../ui/search.js';
import { toast, openDialog } from '../ui/overlay.js';
import { tweenNumber, pulse } from '../ui/motion.js';
import { state, save } from '../store.js';
import { getProperty, getRoom, EXTRAS, VOUCHERS } from '../data/catalog.js';
import { inventory, quoteDraft, holdUnits } from '../api.js';
import { bunksOf, unitIds, unitInfo, unitWord } from '../domain/units.js';
import { stayNudge, quote, RATE_PLANS, MEAL_PLANS } from '../domain/pricing.js';
import { unitsNeeded, whyNot, defaultSplit, checkSplit, partyLabel } from '../domain/occupancy.js';

export const title = () => 'Choose your room';

export const ctxOf = () => {
  const d = state.draft;
  const property = d && getProperty(d.propertyId);
  const room = property && getRoom(property, d.roomId);
  return room ? { d, property, room } : null;
};
export const noDraft = () => html`<section class="container page">${empty('bed', 'No booking in progress', 'Pick a stay and a room to start. Your search is saved.', html`<a class="btn" href="#/stays">Find a stay</a>`)}</section>`;

/** Keep the draft consistent with the room type, free units and party. */
function normalise(d, property, room) {
  const free = inventory.freeUnits(property, room, d.checkIn, d.checkOut);
  const party = { adults: d.adults, children: d.children, rooms: state.search.rooms };
  const need = unitsNeeded(room, party);
  d.units = d.units.filter((u) => free.includes(u)).slice(0, need || 0);
  if (room.type === 'private' && need && d.units.length < need) d.units = [...d.units, ...free.filter((u) => !d.units.includes(u))].slice(0, need);
  if (room.type === 'private' && d.split.length !== d.units.length) d.split = defaultSplit(d.units.length || 1, d.adults, d.children);
  if (room.type === 'dorm') d.split = d.units.map(() => ({ adults: 1, children: 0 }));
  d.guests = d.adults + d.children;
  return { free, need };
}

/** Total for a variant of the draft (to show what a meal or rate option would cost). */
const totalWith = (d, room, property, patch) => {
  const q = quote({ room, units: Math.max(1, d.units.length || unitsNeeded(room, { adults: d.adults, children: d.children, rooms: state.search.rooms }) || 1), nights: nightsBetween(d.checkIn, d.checkOut), guests: d.guests, rate: d.rate, meal: d.meal, extras: d.extras, voucher: d.voucher, catalog: { EXTRAS, VOUCHERS }, allowedExtras: property.extras, ...patch });
  return q.total;
};

export function render({ query }) {
  const c = ctxOf();
  if (!c) return noDraft();
  const { d, property, room } = c;
  const { free, need } = normalise(d, property, room);
  const nights = nightsBetween(d.checkIn, d.checkOut);
  const keep = Object.fromEntries(free.map((u) => [u, inventory.keepHorizon(property, room, u, d.checkOut, 21)]));
  if (d.showKeep === undefined) d.showKeep = true;
  const splitErr = room.type === 'private' && d.units.length ? checkSplit(d.split, room, d.adults, d.children) : '';
  const ready = need && d.units.length === need && !splitErr;
  const q = d.units.length ? quoteDraft() : null;
  const nudge = need ? stayNudge(room.price, need, nights) : null;
  save();

  const cta = html`<button class="btn btn--block btn--lg" data-continue ${ready ? '' : 'disabled'}>${ready ? 'Continue' : !need ? 'Pick another room type' : d.units.length < need ? `Choose ${need - d.units.length} more ${unitWord(room, need - d.units.length)}` : 'Fix room guests'}</button>`;

  return html`<section class="container page flow">
    ${stepper('room')}
    <div class="flow__layout">
      <div class="flow__main stack-5">
        <div>${backLink(`#/stay/${property.id}`, property.short)}<h1 class="h-page" style="margin-top:8px">Choose your room</h1></div>

        <div class="card card--pad stack-4">
          <div class="segmented" role="group" aria-label="Room type">${property.rooms.map((r) => {
            const n = inventory.freeUnits(property, r, d.checkIn, d.checkOut).length;
            const why = whyNot(r, { adults: d.adults, children: d.children });
            return html`<button type="button" data-switch="${r.id}" aria-pressed="${r.id === room.id}" ${why ? html`disabled title="${why}"` : ''}>${r.name}<small>${why ? 'Not for your group' : n ? `${n} free` : 'Full'}</small></button>`;
          })}</div>
          <details class="dates-edit" ${query.edit === 'dates' ? 'open' : ''}><summary><span>${icon('calendar', 'icon-sm')} ${fmtRange(d.checkIn, d.checkOut)} · ${plural(nights, 'night')} · ${partyLabel({ adults: d.adults, children: d.children, rooms: need || state.search.rooms })}</span><span class="link">Change</span></summary>
            ${searchBar({ noWhere: true, label: 'Update' })}</details>
        </div>

        <section class="card card--pad stack-4" aria-labelledby="pick-h">
          <div class="row-between"><h2 id="pick-h" class="section-title" style="margin:0">${room.type === 'dorm' ? (need > 1 ? `Pick ${need} beds` : 'Pick your bed') : need > 1 ? `Pick ${need} rooms` : 'Your room'}</h2>
            ${free.length && need ? html`<button class="btn btn--quiet btn--sm" data-best>${icon('sparkle', 'icon-sm')} Best for me</button>` : ''}</div>
          ${room.women ? html`<p class="note">${icon('shield')}<span>Female-only dorm. We confirm this with every guest before check-in.</span></p>` : ''}
          ${!need ? html`<p class="note note--warn">${icon('info')}<span>${whyNot(room, { adults: d.adults, children: d.children })}. Choose another room type above.</span></p>`
          : free.length < need ? html`<p class="note note--warn">${icon('alert')}<span>Only ${free.length} free for these dates. Try another room type or <a class="link" href="#/book/room?edit=dates">change dates</a>.</span></p>`
          : room.type === 'dorm' ? dormMap(room, d, free, keep, need) : roomTiles(room, d, free, keep)}
          ${free.length && need ? html`<label class="check small"><input type="checkbox" data-keep ${d.showKeep ? 'checked' : ''}>Show how many nights each ${unitWord(room)} stays free after ${fmtDay(d.checkOut)}</label>` : ''}
        </section>

        ${room.type === 'private' && d.units.length ? html`<section class="card card--pad stack-3" aria-labelledby="who-h">
          <h2 id="who-h" class="section-title" style="margin:0">Who’s staying where</h2>
          <p class="small muted">Up to ${room.sleeps} per room, at least one adult in each.</p>
          ${d.split.map((r, i) => html`<div class="who"><strong class="small">${unitInfo(room, d.units[i]).label}</strong>
            ${['adults', 'children'].map((k) => html`<div class="counter__ctl" role="group" aria-label="${k} in room ${i + 1}"><span class="small muted">${k === 'adults' ? 'Adults' : 'Children'}</span>
              <button type="button" data-split="${i}" data-k="${k}" data-d="-1" aria-label="Fewer ${k} in room ${i + 1}" ${r[k] <= (k === 'adults' ? 1 : 0) ? 'disabled' : ''}>${icon('minus', 'icon-sm')}</button><output>${r[k]}</output>
              <button type="button" data-split="${i}" data-k="${k}" data-d="1" aria-label="More ${k} in room ${i + 1}" ${r.adults + r.children >= room.sleeps ? 'disabled' : ''}>${icon('plus', 'icon-sm')}</button></div>`)}</div>`)}
          ${splitErr ? html`<p class="field__error" role="alert">${icon('alert', 'icon-sm')}${splitErr}</p>` : ''}
        </section>` : ''}

        ${need ? html`<section class="card card--pad stack-3" aria-labelledby="meal-h"><h2 id="meal-h" class="section-title" style="margin:0">Meals</h2>
          <div class="choices choices--2">${Object.values(MEAL_PLANS).map((m) => html`<label class="choice"><input type="radio" name="meal" value="${m.id}" ${d.meal === m.id ? 'checked' : ''}><span class="choice__mark"></span>
            <span class="choice__body"><span class="choice__title">${m.label}</span><span class="choice__desc">${m.note}</span></span>
            <span class="choice__aside">${m.perGuestNight ? `+${inr(totalWith(d, room, property, { meal: m.id }) - totalWith(d, room, property, { meal: 'none' }))}` : 'Included'}<small>${m.perGuestNight ? `${inr(m.perGuestNight)} per guest per night` : ''}</small></span></label>`)}</div></section>

        <section class="card card--pad stack-3" aria-labelledby="rate-h"><h2 id="rate-h" class="section-title" style="margin:0">Cancellation</h2>
          <div class="choices">${Object.values(RATE_PLANS).map((r) => html`<label class="choice"><input type="radio" name="rate" value="${r.id}" ${d.rate === r.id ? 'checked' : ''}><span class="choice__mark"></span>
            <span class="choice__body"><span class="choice__title">${r.label}</span><span class="choice__desc">${r.note}</span></span>
            <span class="choice__aside num">${inr(totalWith(d, room, property, { rate: r.id }))}<small>${r.pct ? `save ${inr(totalWith(d, room, property, { rate: 'flex' }) - totalWith(d, room, property, { rate: r.id }))}` : 'total'}</small></span></label>`)}</div></section>` : ''}

        ${nudge ? html`<div class="nudge">${icon('sparkle')}<div><strong>${nudge.extraCost <= 0 ? `${nights + nudge.addNights} nights costs ${inr(-nudge.extraCost)} less than ${nights}` : `Add ${plural(nudge.addNights, 'night')} for ${inr(nudge.extraCost)}`}</strong><p class="small muted">${nights + nudge.addNights} nights unlocks the ${nudge.tier.label.toLowerCase()} (−${nudge.tier.pct}%).</p></div>
          <button class="btn btn--secondary btn--sm" data-nudge="${nudge.addNights}">Make it ${nights + nudge.addNights}</button></div>` : ''}
      </div>

      <div class="flow__aside">${summary({ property, room, draft: d, q, cta: html`${cta}<p class="xsmall muted" style="text-align:center">We hold your ${unitWord(room, need || 1)} for 10 minutes. No charge yet.</p>` })}</div>
    </div>
    ${mobileBar(q, cta)}
  </section>`;
}

function dormMap(room, d, free, keep, need) {
  return html`<div class="legend small"><span><i class="sw sw--free"></i>Free</span><span><i class="sw sw--sel"></i>Yours</span><span><i class="sw sw--taken"></i>Taken</span>${d.showKeep ? html`<span><b class="keep">+9</b>Nights free after you leave</span>` : ''}</div>
    <div class="dorm" role="group" aria-label="Bed map, ${room.name}. ${d.units.length} of ${need} chosen.">
      <div class="dorm__wall">${icon('window', 'icon-sm')}Window</div>
      <div class="dorm__bunks">${bunksOf(room).map((pair, i) => html`<div class="bunk"><span class="bunk__n">Bunk ${i + 1}</span>${[...pair].reverse().map((u) => {
        const info = unitInfo(room, u), isFree = free.includes(u), sel = d.units.includes(u), k = keep[u];
        return html`<button type="button" class="bed ${sel ? 'is-sel' : isFree ? 'is-free' : 'is-taken'}" data-unit="${u}" ${isFree ? '' : 'disabled'} aria-pressed="${sel}"
          aria-label="${info.label}${info.spot ? ', ' + info.spot : ''}. ${isFree ? `Free${k ? `, stays free ${k} more nights after checkout` : ''}` : 'Taken'}">
          ${icon('bed', 'icon-sm')}<span>${info.position === 'lower' ? 'Lower' : 'Upper'}</span>${isFree && d.showKeep ? html`<b class="keep ${k >= 7 ? 'is-long' : k === 0 ? 'is-none' : ''}">${k >= 21 ? '21+' : `+${k}`}</b>` : ''}</button>`;
      })}</div>`)}</div>
      <div class="dorm__wall">${icon('door', 'icon-sm')}Door</div>
    </div>
    ${d.units.length ? html`<ul class="picked small">${d.units.map((u) => { const info = unitInfo(room, u), k = keep[u] || 0; return html`<li>${icon('check', 'icon-sm')}<span><strong>${info.label}</strong>${info.spot ? `, ${info.spot}` : ''}. ${k ? `You could extend up to ${k >= 21 ? '3+ weeks' : plural(k, 'night')} without moving.` : 'Booked the day you leave, so extending means moving beds.'}</span></li>`; })}</ul>` : ''}`;
}

function roomTiles(room, d, free, keep) {
  return html`<div class="tiles">${unitIds(room).map((u) => {
    const isFree = free.includes(u), sel = d.units.includes(u), k = keep[u];
    return html`<button type="button" class="tile ${sel ? 'is-sel' : ''}" data-unit="${u}" ${isFree ? '' : 'disabled'} aria-pressed="${sel}">
      <strong>${unitInfo(room, u).label}</strong><span class="small">${!isFree ? 'Taken' : d.showKeep ? (k ? `Free ${k >= 21 ? '3+ weeks' : plural(k, 'night')} after` : 'Booked right after') : 'Free'}</span></button>`;
  })}</div>`;
}

function bestUnits(room, free, keep, need) {
  if (room.type === 'dorm' && need > 1) {
    const pairs = bunksOf(room).filter((p) => p.every((u) => free.includes(u))).flat().slice(0, need);
    if (pairs.length === need) return pairs;
  }
  const score = (u) => keep[u] * 2 + (room.type === 'dorm' && unitInfo(room, u).position === 'lower' ? 3 : 0);
  return [...free].sort((a, b) => score(b) - score(a)).slice(0, need);
}

export function mount(root, { refresh, go, query }) {
  const c = ctxOf();
  if (!c) return;
  const { d, property, room } = c;
  const need = unitsNeeded(room, { adults: d.adults, children: d.children, rooms: state.search.rooms });
  const off = bindSearchBar(root, { onSearch: () => {
    Object.assign(d, { checkIn: state.search.checkIn, checkOut: state.search.checkOut, adults: state.search.adults, children: state.search.children });
    d.split = []; save(); refresh(); toast('Dates and guests updated');
  } });
  if (query.edit === 'dates') setTimeout(() => $('[data-open="dates"]', root)?.click(), 50);
  // keep the chosen room type visible if the selector overflows on narrow screens
  const seg = $('.segmented', root), on = seg && seg.querySelector('[aria-pressed="true"]');
  if (seg && on && seg.scrollWidth > seg.clientWidth) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const oldTotal = quoteDraft()?.total;

  const update = () => {
    save();
    refresh();
    const q = quoteDraft();
    const el = $('[data-total]');
    if (q && el && oldTotal != null) { tweenNumber(el, oldTotal, q.total, inr); pulse(el); }
  };

  root.addEventListener('click', async (e) => {
    const t = e.target;
    const unit = t.closest('[data-unit]');
    if (unit && !unit.disabled) {
      const u = unit.dataset.unit;
      if (d.units.includes(u)) d.units = d.units.filter((x) => x !== u);
      else if (need === 1) d.units = [u];
      else if (d.units.length < need) d.units.push(u);
      else { d.units = [...d.units.slice(1), u]; }
      d.split = [];
      update(); return;
    }
    const sw = t.closest('[data-switch]');
    if (sw && !sw.disabled) { d.roomId = sw.dataset.switch; d.units = []; d.split = []; update(); return; }
    const sp = t.closest('[data-split]');
    if (sp && !sp.disabled) { const r = d.split[Number(sp.dataset.split)]; r[sp.dataset.k] += Number(sp.dataset.d); update(); return; }
    if (t.closest('[data-best]')) {
      const free = inventory.freeUnits(property, room, d.checkIn, d.checkOut);
      const keep = Object.fromEntries(free.map((u) => [u, inventory.keepHorizon(property, room, u, d.checkOut, 21)]));
      d.units = bestUnits(room, free, keep, need); d.split = [];
      update(); toast(room.type === 'dorm' ? 'Lower bunks first, and beds that stay free longest' : 'Rooms that stay free longest after your stay');
      return;
    }
    const nudge = t.closest('[data-nudge]');
    if (nudge) { d.checkOut = addDays(d.checkOut, Number(nudge.dataset.nudge)); state.search.checkOut = d.checkOut; update(); toast('Long-stay rate applied'); return; }
    if (t.closest('[data-price-details]')) { openDialog(html`<h2>Price details</h2>${priceLines(quoteDraft())}`, { label: 'Price details' }); return; }
    const cont = t.closest('[data-continue]');
    if (cont && !cont.disabled) {
      $$('[data-continue]', root).forEach((b) => { b.classList.add('is-loading'); b.textContent = 'Holding your room'; });
      const r = await holdUnits();
      if (!r.ok) { toast('Someone just took that. Please pick again.', 'error'); d.units = []; save(); refresh(); return; }
      go('#/book/guest');
    }
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'meal') { d.meal = t.value; update(); }
    if (t.name === 'rate') { d.rate = t.value; update(); }
    if (t.matches('[data-keep]')) { d.showKeep = t.checked; save(); refresh(); }
  });
  return off;
}
