/**
 * OCCUPANCY RULES: who can stay in what.
 *   Dorms: adults only (18+), one guest per bed, so a party needs one bed per adult.
 *   Private rooms: up to `room.sleeps` people per room (children count), at least one adult per room.
 * The search asks for adults, children and rooms; these functions decide whether a room type
 * can host that party and how the guests are split across rooms.
 */

/** Units (beds or rooms) a party needs in this room type, or null if the type can't host them. */
export function unitsNeeded(room, { adults, children = 0, rooms = 1 }) {
  if (room.type === 'dorm') return children > 0 ? null : adults;
  const people = adults + children;
  const n = Math.max(rooms, Math.ceil(people / room.sleeps));
  return n > adults ? null : n; // every room needs an adult
}

/** Human reason a room type can't host the party (for disabled states). */
export function whyNot(room, party) {
  if (room.type === 'dorm' && party.children > 0) return 'Dorms are for guests 18 and over';
  if (room.type !== 'dorm' && Math.ceil((party.adults + party.children) / room.sleeps) > party.adults) return 'Each room needs at least one adult';
  return '';
}

/** Spread guests evenly across `n` rooms: adults first (one per room), then children. */
export function defaultSplit(n, adults, children) {
  const split = Array.from({ length: n }, () => ({ adults: 0, children: 0 }));
  for (let i = 0; i < adults; i++) split[i % n].adults++;
  for (let i = 0; i < children; i++) {
    // put each child in the room with the most free space
    const room = split.reduce((best, r, j) => (r.adults + r.children < split[best].adults + split[best].children ? j : best), 0);
    split[room].children++;
  }
  return split;
}

/** Is a split valid for this room type? Returns an error message or ''. */
export function checkSplit(split, room, adults, children) {
  const a = split.reduce((s, r) => s + r.adults, 0);
  const c = split.reduce((s, r) => s + r.children, 0);
  if (a !== adults || c !== children) return `Place all ${adults + children} guests (${a + c} placed).`;
  for (const [i, r] of split.entries()) {
    if (r.adults < 1) return `Room ${i + 1} needs at least one adult.`;
    if (r.adults + r.children > room.sleeps) return `Room ${i + 1} sleeps up to ${room.sleeps}.`;
  }
  return '';
}

export const partyLabel = ({ adults, children = 0, rooms = 1 }) =>
  [`${adults} ${adults === 1 ? 'adult' : 'adults'}`, children ? `${children} ${children === 1 ? 'child' : 'children'}` : '', `${rooms} ${rooms === 1 ? 'room' : 'rooms'}`].filter(Boolean).join(' · ');
