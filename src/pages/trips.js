/**
 * TRIPS (guest dashboard): leads with "Next up", the single most useful action right now
 * (extend before checkout, get ready to arrive, leave feedback), then the lists.
 */
import { html, $ } from '../core/html.js';
import { icon } from '../ui/icons.js';
import { photo } from '../ui/photo.js';
import { tripCard, empty } from '../ui/components.js';
import { reveal } from '../ui/motion.js';
import { state, TODAY } from '../store.js';
import { getProperty, getRoom } from '../data/catalog.js';
import { inventory, findBooking } from '../api.js';
import { statusOf, nextAction, currentAllocations } from '../domain/bookings.js';
import { eventsDuring } from '../domain/community.js';
import { unitWord } from '../domain/units.js';
import { fmtDayW, addDays } from '../core/dates.js';

export const title = () => 'Trips';
const PRIORITY = { extend: 0, prepare: 1, stay: 2, review: 3, upcoming: 4 };

export function actionFor(b) {
  const p = getProperty(b.propertyId);
  const alloc = currentAllocations(b);
  const room = getRoom(p, alloc[0].roomId);
  const keep = Math.min(...alloc.map((a) => inventory.keepHorizon(p, room, a.unit, b.checkOut, 14, b.ref)));
  const ev = eventsDuring(p, TODAY, addDays(TODAY, 4), 1)[0];
  return nextAction(b, TODAY, { keep, unitWord: unitWord(room), nextEvent: ev && `${ev.name}, ${fmtDayW(ev.date)} ${ev.time}` });
}

export function render({ query }) {
  const tab = query.tab || 'current';
  const all = [...state.bookings].sort((a, b) => (a.checkIn < b.checkIn ? -1 : 1));
  const groups = {
    current: all.filter((b) => ['in-stay', 'upcoming'].includes(statusOf(b, TODAY))),
    past: all.filter((b) => statusOf(b, TODAY) === 'completed').reverse(),
    cancelled: all.filter((b) => statusOf(b, TODAY) === 'cancelled'),
  };
  const next = all.map((b) => ({ b, a: actionFor(b) })).filter((x) => x.a).sort((x, y) => PRIORITY[x.a.kind] - PRIORITY[y.a.kind])[0];

  return html`<section class="container page">
    <div class="row-between" style="margin-bottom:24px"><h1 class="h-page">Trips</h1><a class="btn btn--secondary btn--sm" href="#/stays">${icon('plus', 'icon-sm')} New booking</a></div>

    <form class="card card--pad" data-lookup style="margin-bottom:24px;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
      <div class="field" style="flex:1;min-width:160px;margin:0">
        <label class="label" for="lk-ref">Booking ID</label>
        <input class="input" id="lk-ref" name="ref" placeholder="e.g. SOC-M4X8A" required>
      </div>
      <div class="field" style="flex:1.2;min-width:200px;margin:0">
        <label class="label" for="lk-email">Email <span class="muted">(optional)</span></label>
        <input class="input" id="lk-email" name="email" type="email" placeholder="ananya.demo@example.com">
      </div>
      <button class="btn btn--secondary" type="submit">${icon('search', 'icon-sm')} Find booking</button>
      <p class="field__error" id="lk-err" hidden style="width:100%;margin:0"></p>
    </form>

    ${next ? html`<a class="nextup card" href="#/trips/${next.b.ref}?tab=${next.a.tab}">
      ${photo(getProperty(next.b.propertyId).hero, { ratio: '4x3', sizes: '200px' })}
      <div class="nextup__body"><p class="eyebrow">Next up · ${getProperty(next.b.propertyId).short}</p><h2>${next.a.title}</h2><p class="muted">${next.a.body}</p>
        <span class="btn btn--sm">${next.a.cta}</span></div></a>` : ''}

    <div class="tabs" role="tablist" aria-label="Trips">${[['current', 'Upcoming'], ['past', 'Past'], ['cancelled', 'Cancelled']].map(([k, l]) => html`<a role="tab" aria-selected="${tab === k}" href="#/trips?tab=${k}">${l} <span class="muted">${groups[k].length}</span></a>`)}</div>
    <div class="trip-grid">${(groups[tab] || []).length
      ? groups[tab].map((b) => { const p = getProperty(b.propertyId); return html`<div data-reveal>${tripCard(b, p, getRoom(p, b.roomId))}</div>`; })
      : empty('calendar', tab === 'current' ? 'No upcoming trips' : 'Nothing here yet', tab === 'current' ? 'When you book, your stay appears here with everything you need.' : 'Trips will show up here.', html`<a class="btn" href="#/">Find a stay</a>`)}</div>
  </section>`;
}

export function mount(root, { go }) {
  reveal(root.querySelectorAll('[data-reveal]'));
  const form = $('[data-lookup]', root);
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const res = findBooking(String(fd.get('ref') || ''), String(fd.get('email') || ''));
    const err = $('#lk-err', root);
    if (!res.ok) {
      err.textContent = res.error;
      err.hidden = false;
      return;
    }
    err.hidden = true;
    go(`#/trips/${res.booking.ref}`);
  });
}
