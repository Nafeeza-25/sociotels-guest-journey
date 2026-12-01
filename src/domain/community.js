/**
 * WHO'S AROUND: the "socially connected" part of Sociotels, made concrete.
 * For a stay, show an anonymous picture of who else is in the house on those nights
 * (counts by trip type, never names) and which community events fall inside the stay.
 *
 * Prototype: counts are derived from the property's occupancy and a seed, so they are stable.
 * Production: aggregated from real bookings' "purpose of stay" field, shown only above a
 * minimum count (e.g. 3) so no individual guest can be identified.
 */
import { eachNight, weekdayIndex } from '../core/dates.js';
import { seeded } from '../core/format.js';

export function whosAround(property, checkIn, checkOut) {
  const beds = property.rooms.reduce((n, r) => n + r.units * r.sleeps, 0);
  const rand = seeded(`${property.id}:${checkIn}:${checkOut}`);
  const people = Math.max(4, Math.round(beds * property.occupancy * (0.8 + rand() * 0.4)));
  const w = property.vibe;
  const total = w.work + w.social + w.quiet;
  const split = (v) => Math.max(1, Math.round((people * v) / total));
  const groups = [
    { key: 'work', label: 'working remotely', n: split(w.work) },
    { key: 'social', label: 'travelling solo', n: split(w.social) },
    { key: 'quiet', label: 'here for a slow week', n: split(w.quiet) },
  ];
  const longStayers = Math.round(people * (w.work > 0.8 ? 0.35 : 0.15));
  return { people, groups, longStayers };
}

/** Events that happen during the stay, with real dates. */
export function eventsDuring(property, checkIn, checkOut, limit = 6) {
  const out = [];
  for (const night of eachNight(checkIn, checkOut)) {
    for (const [dow, name, time] of property.events) if (weekdayIndex(night) === dow) out.push({ date: night, name, time });
    if (out.length >= limit) break;
  }
  return out.slice(0, limit);
}
