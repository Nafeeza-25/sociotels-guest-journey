/**
 * STEP 5 · CONFIRMED
 * Booking ID up top, the complete summary, and the next useful actions: save it, share it,
 * talk to the house, manage it.
 */
import { html, $ } from '../core/html.js';
import { inr, plural, firstName } from '../core/format.js';
import { fmtDayW, nightsBetween } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { photo } from '../ui/photo.js';
import { stepper, empty } from '../ui/components.js';
import { downloadIcs, downloadReceipt } from '../ui/files.js';
import { toast } from '../ui/overlay.js';
import { popIn } from '../ui/motion.js';
import { getProperty, getRoom } from '../data/catalog.js';
import { getBooking, inventory } from '../api.js';
import { unitInfo, unitWord } from '../domain/units.js';
import { MEAL_PLANS, RATE_PLANS } from '../domain/pricing.js';
import { cancellationText } from './review.js';

export const title = () => 'Booking confirmed';

export function render({ params }) {
  const b = getBooking(params.ref);
  if (!b) return html`<section class="container page">${empty('alert', 'Booking not found', 'It may have been removed when the demo was reset.', html`<a class="btn" href="#/trips">Your trips</a>`)}</section>`;
  const p = getProperty(b.propertyId), room = getRoom(p, b.roomId);
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const units = b.allocations.map((a) => a.unit);
  const keep = Math.min(...units.map((u) => inventory.keepHorizon(p, room, u, b.checkOut, 14, b.ref)));

  return html`<section class="container page flow flow--narrow">
    ${stepper('done', { reached: 'done' })}
    <div class="booked">
      <span class="booked__tick" aria-hidden="true">${icon('check', 'icon-lg')}</span>
      <h1 class="display booked__title">You’re booked, ${firstName(b.guest.name)}.</h1>
      <p class="muted">Confirmation sent to ${b.guest.email} and WhatsApp (simulated).</p>
      <p class="booked__id">Booking ID <strong class="mono">${b.ref}</strong></p>
    </div>

    <article class="card booked__card">
      ${photo(p.hero, { ratio: 'wide', sizes: '(max-width: 760px) 100vw, 720px' })}
      <div class="card--pad stack-4">
        <div><h2>${p.name}</h2><p class="small muted">${p.address}</p></div>
        <dl class="kv">
          <div><dt>Check-in</dt><dd>${fmtDayW(b.checkIn)}, from ${p.checkIn}</dd></div>
          <div><dt>Check-out</dt><dd>${fmtDayW(b.checkOut)}, by ${p.checkOut}</dd></div>
          <div><dt>Stay</dt><dd>${plural(nights, 'night')} · ${plural(b.adults || b.guests, 'adult')}${b.children ? `, ${plural(b.children, 'child', 'children')}` : ''}</dd></div>
          <div><dt>${room.name}</dt><dd>${units.map((u) => unitInfo(room, u).label).join(', ')}</dd></div>
          <div><dt>Meals · rate</dt><dd>${MEAL_PLANS[b.meal || 'none'].label} · ${RATE_PLANS[b.rate || 'flex'].label}</dd></div>
          <div><dt>Paid</dt><dd>${inr(b.paid)}${b.paid < b.total ? ` · ${inr(b.total - b.paid)} at check-in` : ' · in full'}</dd></div>
        </dl>
        <div class="small stack-2 divider" style="padding-top:16px">${cancellationText(b.rate || 'flex', b.checkIn, p.checkIn)}</div>
      </div>
    </article>

    <div class="booked__actions">
      <a class="btn btn--lg" href="#/trips/${b.ref}">Manage booking</a>
      <a class="btn btn--secondary btn--lg" href="#/trips/${b.ref}?tab=messages">${icon('chat', 'icon-sm')} Message the house</a>
    </div>
    <div class="row wrap" style="justify-content:center">
      <button class="btn btn--quiet btn--sm" data-receipt>${icon('download', 'icon-sm')} Download receipt</button>
      <button class="btn btn--quiet btn--sm" data-ics>${icon('calendar', 'icon-sm')} Add to calendar</button>
      <button class="btn btn--quiet btn--sm" data-share>${icon('share', 'icon-sm')} Share plans</button>
    </div>

    <section class="card card--pad">
      <h2 class="section-title">What happens next</h2>
      <ol class="timeline">
        <li class="is-done"><span>${icon('check', 'icon-sm')}</span><div><strong>Booked</strong><p class="small muted">Your ${units.length > 1 ? `${units.length} ${unitWord(room, units.length)} are` : `${unitWord(room)} is`} reserved.</p></div></li>
        <li><span>${icon('chat', 'icon-sm')}</span><div><strong>Before you arrive</strong><p class="small muted">Tell the house roughly when you’ll arrive, so your keycard is ready.</p></div></li>
        <li><span>${icon('key', 'icon-sm')}</span><div><strong>${fmtDayW(b.checkIn)}</strong><p class="small muted">Check in from ${p.checkIn} with a photo ID.</p></div></li>
        <li><span>${icon('refresh', 'icon-sm')}</span><div><strong>Want to stay longer?</strong><p class="small muted">${keep ? `Your ${unitWord(room)} is free for ${keep >= 14 ? '2+ weeks' : plural(keep, 'more night')} after checkout. Extend from Trips.` : `Your ${unitWord(room)} is booked after you, but Trips will offer another.`}</p></div></li>
      </ol>
    </section>
  </section>`;
}

export function mount(root, { params }) {
  const b = getBooking(params.ref);
  if (!b) return;
  const p = getProperty(b.propertyId);
  popIn($('.booked__tick', root), { scale: 0.6, y: 0 });
  $('[data-ics]', root).addEventListener('click', () => { downloadIcs(b); toast('Calendar file downloaded'); });
  $('[data-receipt]', root).addEventListener('click', () => { downloadReceipt(b); toast('Receipt downloaded'); });
  $('[data-share]', root).addEventListener('click', async () => {
    const text = `I'm staying at ${p.name}, ${p.city}, ${fmtDayW(b.checkIn)} – ${fmtDayW(b.checkOut)}.`;
    if (navigator.share) { try { await navigator.share({ text }); } catch { /* closed */ } }
    else { try { await navigator.clipboard.writeText(text); toast('Trip details copied to share'); } catch { window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener'); } }
  });
}
