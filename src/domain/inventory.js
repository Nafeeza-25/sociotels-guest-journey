/**
 * INVENTORY ENGINE: is this bed free for these nights?
 *
 * Every unit has a set of occupied night ranges, which come from three sources:
 *   1. "external" occupancy: guests who booked through other channels (OTAs, walk-ins).
 *      In the prototype this is generated deterministically from a seed, so it looks
 *      realistic and is identical on every reload. In production it arrives from the
 *      channel manager (e.g. AxisRooms) and is written to the same table as our bookings.
 *   2. "forced" blocks: fixed blocks the demo needs so that it can show a stay-extension conflict.
 *   3. Sociotels bookings made in the prototype (each has `allocations`: unit + date range).
 *
 * A stay [checkIn, checkOut) is free only if no occupied range overlaps any of its nights.
 * Production equivalent: a `unit_nights(unit_id, night)` table with a UNIQUE key, written
 * inside one transaction, so two guests can never hold the same bed on the same night.
 *
 * Everything here is a pure function of its inputs, so it is unit-tested in tests/domain.test.mjs.
 */
import { nightsBetween, addDays } from '../core/dates.js';
import { seeded } from '../core/format.js';
import { unitIds } from './units.js';

const EPOCH = '2026-01-01';   // day index 0; ranges below are stored as day indexes
const CHUNK = 56;             // external occupancy is generated in 8-week chunks

const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;

/** External (non-Sociotels) occupancy for one unit inside one 8-week chunk. */
function externalChunk(key, chunk, occupancy) {
  const rand = seeded(`${key}#${chunk}`);
  const start = chunk * CHUNK, end = start + CHUNK;
  const meanLen = 5;                                   // other guests stay 2–8 nights
  const meanGap = (meanLen * (1 - occupancy)) / occupancy;
  const out = [];
  let cur = start;
  while (cur < end) {
    const gap = Math.floor(rand() * meanGap * 2);
    const len = 2 + Math.floor(rand() * 7);
    const s = cur + gap;
    if (s >= end) break;
    out.push([s, Math.min(end, s + len)]);
    cur = s + len;
  }
  return out;
}

/**
 * createInventory wires the engine to its data sources. `getBookings` and `getForced`
 * are functions so the engine always sees the latest state.
 */
export function createInventory({ getBookings, getForced = () => [] }) {
  const cache = new Map();
  const idx = (iso) => nightsBetween(EPOCH, iso);

  function externalBlocks(property, room, uid, from, to) {
    const key = `${property.id}:${room.id}:${uid}`;
    // Each unit gets its own occupancy around the property average: some beds are busy,
    // some are quiet. Real hostels look like this, and it means long stays are possible.
    // Rooms flagged `longStay` are kept mostly for weekly/monthly guests, so see little short-stay traffic.
    const base = property.occupancy * (room.longStay ? 0.3 : 1);
    const unitOcc = Math.min(0.9, Math.max(0.06, base * (0.1 + seeded(key)() * 1.4)));
    const out = [];
    for (let c = Math.floor(from / CHUNK); c <= Math.floor((to - 1) / CHUNK); c++) {
      const ck = `${key}#${c}`;
      if (!cache.has(ck)) cache.set(ck, externalChunk(key, c, unitOcc));
      out.push(...cache.get(ck));
    }
    // Demo overrides: "block" ranges replace generated blocks they touch; "clear" ranges only remove them
    // (used so the seeded demo bookings and the extension scenario behave the same on every run).
    const mine = getForced().filter((f) => f.key === key).map((f) => ({ r: [idx(f.from), idx(f.to)], clear: !!f.clear }));
    const kept = out.filter(([s, e]) => !mine.some(({ r }) => overlaps(s, e, r[0], r[1])));
    return kept.concat(mine.filter((m) => !m.clear).map((m) => m.r));
  }

  /** Who occupies this unit on these nights? Returns null if free. */
  function occupant(property, room, uid, checkIn, checkOut, ignoreRef) {
    const a = idx(checkIn), b = idx(checkOut);
    for (const bk of getBookings()) {
      if (bk.status === 'cancelled' || bk.ref === ignoreRef || bk.propertyId !== property.id) continue;
      if (bk.allocations.some((al) => al.roomId === room.id && al.unit === uid && overlaps(a, b, idx(al.from), idx(al.to)))) return { kind: 'sociotels', booking: bk };
    }
    if (externalBlocks(property, room, uid, a, b).some(([s, e]) => overlaps(a, b, s, e))) return { kind: 'external' };
    return null;
  }

  const isUnitFree = (property, room, uid, checkIn, checkOut, ignoreRef) =>
    checkOut > checkIn && !occupant(property, room, uid, checkIn, checkOut, ignoreRef);

  const freeUnits = (property, room, checkIn, checkOut, ignoreRef) =>
    unitIds(room).filter((u) => isUnitFree(property, room, u, checkIn, checkOut, ignoreRef));

  /** Free units per room type, e.g. for listing cards and the property page. */
  const roomAvailability = (property, checkIn, checkOut) =>
    property.rooms.map((room) => ({ room, free: freeUnits(property, room, checkIn, checkOut) }));

  /**
   * KEEP HORIZON: how many extra nights after `checkOut` this unit stays free (capped).
   * Shown on the bed map so a guest whose plans may grow can pick a bed they can keep.
   */
  function keepHorizon(property, room, uid, checkOut, cap = 21, ignoreRef) {
    let n = 0;
    while (n < cap && isUnitFree(property, room, uid, addDays(checkOut, n), addDays(checkOut, n + 1), ignoreRef)) n++;
    return n;
  }

  /** Status of one unit on one night: for the host calendar. */
  function nightStatus(property, room, uid, night) {
    const o = occupant(property, room, uid, night, addDays(night, 1));
    return o ? o.kind : 'free';
  }

  return { isUnitFree, freeUnits, roomAvailability, keepHorizon, nightStatus, occupant };
}
