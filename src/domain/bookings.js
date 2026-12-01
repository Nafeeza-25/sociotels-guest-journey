/**
 * BOOKING RULES: lifecycle status, stay extension and what the guest should do next.
 *
 * A booking stores `allocations`: which unit, in which room type, for which dates.
 * Most bookings have one allocation per unit. A stay extension either stretches the
 * allocation (same bed) or adds a new allocation (switch bed or room for the extra nights),
 * so the history of where the guest slept is never lost.
 */
import { addDays, nightsBetween } from '../core/dates.js';
import { tierFor, TAX_RATE } from './pricing.js';

export function statusOf(b, today) {
  if (b.status === 'cancelled') return 'cancelled';
  if (today >= b.checkOut) return 'completed';
  if (today >= b.checkIn) return 'in-stay';
  return 'upcoming';
}
export const STATUS_LABEL = { upcoming: 'Upcoming', 'in-stay': 'Staying now', completed: 'Completed', cancelled: 'Cancelled' };

/** Units occupied on the last night of the stay (the ones an extension continues from). */
export const currentAllocations = (b) => b.allocations.filter((a) => a.to === b.checkOut);

/** Price of extra nights. If the whole stay now reaches a tier, the extra nights get that tier. */
export function extensionPrice(room, units, totalNights, extraNights) {
  const tier = tierFor(totalNights);
  const net = room.price * units * extraNights * (1 - (tier ? tier.pct : 0) / 100);
  return { amount: Math.round(net * (1 + TAX_RATE)), tier };
}

/**
 * Work out every way the guest can stay `extra` more nights.
 * Returns { sameBed, maxSame, switchTo[], upgrades[] } so the UI can present real choices
 * instead of a dead end when the current bed is taken.
 */
export function extensionOptions({ inventory, booking, property, extra }) {
  const allocs = currentAllocations(booking);
  const room = property.rooms.find((r) => r.id === allocs[0].roomId);
  const from = booking.checkOut;
  const to = addDays(from, extra);
  const total = nightsBetween(booking.checkIn, to);
  const units = allocs.length;

  const sameFree = allocs.every((a) => inventory.isUnitFree(property, room, a.unit, from, to, booking.ref));
  const maxSame = Math.min(...allocs.map((a) => inventory.keepHorizon(property, room, a.unit, from, extra, booking.ref)));

  const result = {
    room, from, to, extra, total,
    sameBed: sameFree ? { price: extensionPrice(room, units, total, extra) } : null,
    maxSame: !sameFree && maxSame > 0 ? { nights: maxSame, to: addDays(from, maxSame), price: extensionPrice(room, units, nightsBetween(booking.checkIn, addDays(from, maxSame)), maxSame) } : null,
    switchTo: [],
    upgrades: [],
  };
  if (sameFree) return result;

  // other units of the same room type, free for the whole extension (single-unit bookings only)
  if (units === 1) {
    result.switchTo = inventory.freeUnits(property, room, from, to, booking.ref)
      .filter((u) => u !== allocs[0].unit).slice(0, 3)
      .map((u) => ({ roomId: room.id, unit: u, price: extensionPrice(room, 1, total, extra) }));
    // other room types (e.g. move from a dorm bed to a private room) if nothing else works
    if (!result.switchTo.length) {
      for (const r of property.rooms) {
        if (r.id === room.id || r.sleeps < booking.guests && r.type === 'private') continue;
        const free = inventory.freeUnits(property, r, from, to, booking.ref);
        if (free.length) result.upgrades.push({ roomId: r.id, unit: free[0], room: r, price: extensionPrice(r, 1, total, extra) });
        if (result.upgrades.length >= 2) break;
      }
    }
  }
  return result;
}

/** Mutates the booking to add the extension. Returns the amount charged. */
export function applyExtension(booking, extra, amount, move) {
  const oldOut = booking.checkOut;
  const newOut = addDays(oldOut, extra);
  if (move) {
    booking.allocations.push({ roomId: move.roomId, unit: move.unit, from: oldOut, to: newOut });
  } else {
    for (const a of booking.allocations) if (a.to === oldOut) a.to = newOut;
  }
  booking.checkOut = newOut;
  booking.total += amount;
  booking.paid += amount;
  booking.extensions = (booking.extensions || []).concat({ nights: extra, amount, at: new Date().toISOString(), move: move || null });
  return amount;
}

/**
 * NEXT BEST ACTION for a booking: the one thing the guest most likely needs right now.
 * This is what makes the dashboard anticipate instead of just list.
 */
export function nextAction(b, today, ctx) {
  const st = statusOf(b, today);
  const daysToIn = nightsBetween(today, b.checkIn);
  const daysToOut = nightsBetween(today, b.checkOut);
  if (st === 'in-stay' && daysToOut <= 3) {
    const keep = ctx.keep;
    return keep > 0
      ? { kind: 'extend', title: `Checking out ${daysToOut === 0 ? 'today' : daysToOut === 1 ? 'tomorrow' : `in ${daysToOut} days`}`, body: `Your ${ctx.unitWord} is free for ${keep} more ${keep === 1 ? 'night' : 'nights'} after that. Staying on takes one tap.`, cta: 'Extend my stay', tab: 'extend' }
      : { kind: 'extend', title: `Checking out ${daysToOut <= 1 ? 'soon' : `in ${daysToOut} days`}`, body: `Your ${ctx.unitWord} is booked after you leave, but we can find you another one if you want to stay.`, cta: 'See options', tab: 'extend' };
  }
  if (st === 'in-stay') return { kind: 'stay', title: 'You’re staying here now', body: ctx.nextEvent ? `Next up: ${ctx.nextEvent}.` : 'Message the house anytime from here.', cta: 'Open messages', tab: 'messages' };
  if (st === 'upcoming' && daysToIn <= 7) {
    const todo = ['eta', 'id'].filter((k) => !(b.checklist || {})[k]).length;
    return { kind: 'prepare', title: `Arriving ${daysToIn === 0 ? 'today' : daysToIn === 1 ? 'tomorrow' : `in ${daysToIn} days`}`, body: todo ? `${todo} quick ${todo === 1 ? 'thing' : 'things'} to sort before you arrive.` : 'You’re all set for arrival.', cta: todo ? 'Get ready' : 'View booking', tab: 'overview' };
  }
  if (st === 'upcoming') return { kind: 'upcoming', title: `Starts in ${daysToIn} days`, body: 'Nothing to do yet. We’ll remind you a week before.', cta: 'View booking', tab: 'overview' };
  if (st === 'completed' && !b.reviewed) return { kind: 'review', title: 'How was it?', body: 'Two minutes of feedback helps the next solo traveller decide.', cta: 'Leave feedback', tab: 'feedback' };
  return null;
}
