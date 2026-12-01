/**
 * API LAYER: the only module that changes bookings, messages or reviews.
 *
 * Every write is async and goes through here, exactly as it would over HTTP. Swapping this
 * prototype for a real backend (PHP/Laravel, as Sociotels prefers) means replacing each
 * function body with a fetch() call to the matching endpoint; pages do not change.
 *
 *   holdUnits        POST /api/holds                 (10-minute hold on the chosen beds)
 *   payAndConfirm    POST /api/bookings              (+ payment-gateway webhook in production)
 *   cancelBooking    POST /api/bookings/{ref}/cancel
 *   extendStay       POST /api/bookings/{ref}/extend
 *   sendMessage      POST /api/threads/{ref}/messages
 *   hostReply        POST /api/host/threads/{ref}/messages
 *   submitReview     POST /api/bookings/{ref}/review
 *
 * Reads (availability, quotes, lists) are synchronous selectors in the prototype for
 * simplicity; in production they become GET endpoints.
 */
import { state, save, TODAY } from './store.js';
import { wait } from './core/format.js';
import { nightsBetween, addDays } from './core/dates.js';
import { EXTRAS, VOUCHERS, getProperty, getRoom } from './data/catalog.js';
import { createInventory } from './domain/inventory.js';
import { quote } from './domain/pricing.js';
import { applyExtension } from './domain/bookings.js';
import { holdIsActiveForDraft, holdSelectionFor } from './domain/holds.js';
import { assistantReply } from './domain/assistant.js';

export const inventory = createInventory({ getBookings: () => state.bookings, getForced: () => state.forced });
export const HOLD_MINUTES = 10;

/* ---------------- selectors ---------------- */

export const getBooking = (ref) => state.bookings.find((b) => b.ref === ref);

/** Quote for the booking in progress (or any draft-shaped object). */
export function quoteDraft(d = state.draft) {
  if (!d) return null;
  const property = getProperty(d.propertyId);
  const room = getRoom(property, d.roomId);
  return quote({
    room, units: d.units.length, nights: nightsBetween(d.checkIn, d.checkOut), guests: d.guests,
    rate: d.rate, meal: d.meal, extras: d.extras, voucher: d.voucher, catalog: { EXTRAS, VOUCHERS }, allowedExtras: property ? property.extras : [],
  });
}

export const unreadForGuest = () =>
  Object.entries(state.threads).reduce((n, [ref, t]) => n + (getBooking(ref) ? t.filter((m) => m.from === 'host' && !m.seen).length : 0), 0);

export const needsHost = (ref) => {
  const t = state.threads[ref] || [];
  const lastHost = t.map((m) => m.from).lastIndexOf('host');
  return t.slice(lastHost + 1).some((m) => m.from === 'guest' && m.needsHost);
};

/* ---------------- writes ---------------- */

const newRef = () => 'SOC-' + Math.random().toString(36).slice(2, 7).toUpperCase();

export async function holdUnits() {
  await wait(250);
  const d = state.draft;
  if (holdIsActiveForDraft(d)) return { ok: true, reused: true };
  const property = getProperty(d.propertyId), room = getRoom(property, d.roomId);
  const ok = d.units.every((u) => inventory.isUnitFree(property, room, u, d.checkIn, d.checkOut));
  if (!ok) return { ok: false };
  d.holdUntil = Date.now() + HOLD_MINUTES * 60e3;
  d.holdSelection = holdSelectionFor(d);
  save();
  return { ok: true };
}

export const holdLeft = () => (state.draft && state.draft.holdUntil ? Math.max(0, state.draft.holdUntil - Date.now()) : 0);

/**
 * Simulated payment gateway.
 *   Card ending 0002, UPI "fail@upi" or the "Test Bank (always fails)" option → declined. Anything valid → success.
 * Production: the browser only talks to the gateway's hosted checkout; our server confirms
 * the booking when the gateway's signed webhook arrives (idempotent on the order id).
 */
export async function payAndConfirm({ method, cardNumber = '', upi = '', bank = '' }) {
  await wait(1400);
  const d = state.draft;
  if ((method === 'card' && cardNumber.endsWith('0002')) || (method === 'upi' && upi.toLowerCase() === 'fail@upi') || (method === 'netbanking' && bank === 'fail')) {
    return { ok: false, reason: 'declined' };
  }
  const property = getProperty(d.propertyId), room = getRoom(property, d.roomId);
  // final re-check: someone may have taken the bed while this guest was paying
  if (!d.units.every((u) => inventory.isUnitFree(property, room, u, d.checkIn, d.checkOut))) return { ok: false, reason: 'taken' };

  const q = quoteDraft(d);
  const booking = {
    ref: newRef(), propertyId: d.propertyId, roomId: d.roomId, guests: d.guests, adults: d.adults, children: d.children,
    rate: d.rate, meal: d.meal, split: d.split, status: 'confirmed',
    checkIn: d.checkIn, checkOut: d.checkOut,
    allocations: d.units.map((unit) => ({ roomId: d.roomId, unit, from: d.checkIn, to: d.checkOut })),
    guest: { ...d.guest }, extras: { ...d.extras }, voucher: q.voucher ? q.voucher.code : '', partner: q.voucher && q.voucher.partner,
    total: q.total, paid: d.payMode === 'deposit' ? q.deposit : q.total, payMode: d.payMode, method,
    createdAt: new Date().toISOString(), checklist: { eta: d.guest.arrival && d.guest.arrival !== 'Not sure yet' },
  };
  state.bookings.unshift(booking);
  state.threads[booking.ref] = [{ from: 'host', text: `Hi ${d.guest.name.split(' ')[0]}! You’re booked at ${property.short}. Ask us anything here: early check-in, directions, the best dosa nearby.`, at: Date.now(), seen: false }];
  const { name, email, phone, gender } = d.guest;
  state.profile = { name, email, phone, gender };
  state.draft = null;
  save();
  return { ok: true, booking };
}

export async function cancelBooking(ref) {
  await wait(500);
  const b = getBooking(ref);
  b.status = 'cancelled';
  b.cancelledAt = new Date().toISOString();
  pushSystem(ref, 'Booking cancelled. A full refund has been started (simulated).');
  save();
}

export async function extendStay(ref, extra, amount, move) {
  await wait(900);
  const b = getBooking(ref);
  const property = getProperty(b.propertyId);
  // re-check before charging, like the payment step
  const room = getRoom(property, move ? move.roomId : b.allocations.find((a) => a.to === b.checkOut).roomId);
  const units = move ? [move.unit] : b.allocations.filter((a) => a.to === b.checkOut).map((a) => a.unit);
  const newOut = addDays(b.checkOut, extra);
  if (!units.every((u) => inventory.isUnitFree(property, room, u, b.checkOut, newOut, ref))) return { ok: false };
  applyExtension(b, extra, amount, move);
  pushSystem(ref, `Stay extended by ${extra} ${extra === 1 ? 'night' : 'nights'}${move ? `, moving to ${room.name} for the extra nights` : ''}. Charged ₹${amount.toLocaleString('en-IN')} (simulated).`);
  save();
  return { ok: true };
}

function pushSystem(ref, text) {
  (state.threads[ref] = state.threads[ref] || []).push({ from: 'system', text, at: Date.now(), seen: true });
}

/** Guest sends a message. The house assistant answers instantly if it can; otherwise staff are flagged. */
export async function sendMessage(ref, text) {
  const t = (state.threads[ref] = state.threads[ref] || []);
  const b = getBooking(ref);
  const answer = assistantReply(getProperty(b.propertyId), text);
  t.push({ from: 'guest', text, at: Date.now(), needsHost: !answer });
  save();
  await wait(900);
  if (answer) t.push({ from: 'assistant', text: answer, at: Date.now(), seen: true });
  else t.push({ from: 'system', text: 'Sent to the property team. They usually reply within 15 minutes (you can reply as them from the Host console).', at: Date.now(), seen: true });
  save();
}

export async function hostReply(ref, text) {
  await wait(300);
  (state.threads[ref] = state.threads[ref] || []).push({ from: 'host', text, at: Date.now(), seen: false });
  save();
}

export function markThreadSeen(ref) {
  let changed = false;
  for (const m of state.threads[ref] || []) if (m.from === 'host' && !m.seen) { m.seen = true; changed = true; }
  if (changed) save();
}

export async function submitReview(ref, review) {
  await wait(500);
  const b = getBooking(ref);
  state.reviews.unshift({ ...review, propertyId: b.propertyId, ref, name: b.guest.name.split(' ')[0] + ' ' + (b.guest.name.split(' ')[1] || '').slice(0, 1) + '.', at: TODAY });
  b.reviewed = true;
  save();
}

export function setChecklist(ref, key, value) {
  const b = getBooking(ref);
  b.checklist = { ...(b.checklist || {}), [key]: value };
  save();
}

export function toggleEventRsvp(ref, eventKey) {
  const b = getBooking(ref);
  if (!b) return false;
  const list = new Set(b.rsvps || []);
  const going = !list.has(eventKey);
  if (going) list.add(eventKey);
  else list.delete(eventKey);
  b.rsvps = [...list];
  save();
  return going;
}

export function submitIdCheckin(ref, { idType, idLast4 }) {
  const b = getBooking(ref);
  if (!b) return;
  b.idCheckin = { idType, idLast4, verifiedAt: new Date().toISOString() };
  b.checklist = { ...(b.checklist || {}), id: true };
  save();
}

export function findBooking(ref, email) {
  const cleanRef = (ref || '').trim().toUpperCase();
  const cleanEmail = (email || '').trim().toLowerCase();
  const b = state.bookings.find((x) => x.ref.toUpperCase() === cleanRef);
  if (!b) return { ok: false, error: 'No booking found with that reference.' };
  if (cleanEmail && b.guest.email.toLowerCase() !== cleanEmail) {
    return { ok: false, error: 'Email does not match that booking reference.' };
  }
  return { ok: true, booking: b };
}
