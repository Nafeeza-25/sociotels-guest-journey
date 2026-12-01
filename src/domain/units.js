/**
 * Physical units. The unit of inventory is what a guest actually sleeps in:
 * a BED in a dorm (B1, B2, ...) or a whole ROOM for private rooms (R1, R2, ...).
 * Dorm beds come in bunks: odd numbers are lower bunks, even numbers upper.
 */

export const unitIds = (room) =>
  Array.from({ length: room.units }, (_, i) => (room.type === 'dorm' ? 'B' : 'R') + (i + 1));

export function unitInfo(room, uid) {
  const n = Number(uid.slice(1));
  if (room.type !== 'dorm') return { label: `Room ${n}`, short: `Room ${n}`, position: null, spot: null };
  const bunk = Math.ceil(n / 2);
  const bunks = Math.ceil(room.units / 2);
  const position = n % 2 ? 'lower' : 'upper';
  const spot = bunk === 1 ? 'by the window' : bunk === bunks ? 'near the door' : null;
  return { label: `Bunk ${bunk} · ${position}`, short: `${bunk}${position === 'lower' ? 'L' : 'U'}`, bunk, position, spot };
}

/** Group dorm beds into bunks: [[B1,B2],[B3,B4],...] */
export function bunksOf(room) {
  const ids = unitIds(room);
  const out = [];
  for (let i = 0; i < ids.length; i += 2) out.push(ids.slice(i, i + 2));
  return out;
}

export const unitWord = (room, n = 1) => (room.type === 'dorm' ? (n === 1 ? 'bed' : 'beds') : n === 1 ? 'room' : 'rooms');
