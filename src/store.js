/**
 * APP STATE: one plain object, saved to localStorage after every change.
 * In production, `bookings`, `reviews` and `threads` live in the database and are fetched
 * through the API; only `search`, `draft` and `filters` would stay in the browser.
 */
import { storage } from './core/storage.js';
import { todayISO, addDays } from './core/dates.js';

const KEY = 'sociotels.prototype.v3';
export const TODAY = todayISO();

const defaults = () => ({
  // guests is kept equal to adults + children (the engine works in guests; the UI asks for both)
  search: { text: '', dest: '', checkIn: addDays(TODAY, 7), checkOut: addDays(TODAY, 10), adults: 1, children: 0, rooms: 1, guests: 1, purposes: [], budget: null, women: false },
  filters: { type: 'any', maxPrice: 4000, amen: [], sort: 'fit' },
  draft: null,        // the booking being made (property, room, beds, guest details, hold timer)
  profile: null,      // remembered after the first booking so returning guests don't retype
  bookings: [],
  reviews: [],
  threads: {},        // booking ref -> messages
  compare: [],
  forced: [],         // demo-only inventory overrides (see domain/inventory.js)
  seeded: false,
});

export const state = Object.assign(defaults(), storage.get(KEY, {}));
export const save = () => storage.set(KEY, state);

/** Party in the current search, always consistent. */
export function setParty({ adults, children, rooms }) {
  const s = state.search;
  s.adults = Math.max(1, adults ?? s.adults);
  s.children = Math.max(0, children ?? s.children);
  s.rooms = Math.min(s.adults, Math.max(1, rooms ?? s.rooms));
  s.guests = s.adults + s.children;
}
export function resetAll() {
  storage.remove(KEY);
  location.hash = '#/';
  location.reload();
}

/* ---------- demo seed: one past stay, one current stay, one upcoming stay ---------- */
const DEMO_GUEST = { name: 'Ananya Rao', email: 'ananya.demo@example.com', phone: '+91 90000 12345', gender: 'female' };

function seed() {
  // The sample trips are defined relative to today ("staying now", "arriving in 12 days").
  // If the demo data was seeded on an earlier day, replace it so the story still works,
  // but keep any bookings, reviews and messages the visitor created themselves.
  if (state.seeded && state.seedDay === TODAY) return;
  if (state.seeded) {
    const demoRefs = new Set(state.bookings.filter((b) => b.demo).map((b) => b.ref));
    state.bookings = state.bookings.filter((b) => !b.demo);
    for (const r of demoRefs) delete state.threads[r];
    state.reviews = state.reviews.filter((r) => !demoRefs.has(r.ref));
  }
  const d = (n) => addDays(TODAY, n);
  const mk = (ref, propertyId, roomId, unit, inDay, outDay, extra = {}) => ({
    ref, propertyId, roomId, guests: 1, adults: 1, children: 0, rate: 'flex', meal: 'none', split: [{ adults: 1, children: 0 }], status: 'confirmed', guest: { ...DEMO_GUEST, purpose: 'work' },
    checkIn: d(inDay), checkOut: d(outDay), allocations: [{ roomId, unit, from: d(inDay), to: d(outDay) }],
    extras: {}, voucher: '', payMode: 'full', method: 'upi', createdAt: new Date(Date.now() - 20 * 864e5).toISOString(), demo: true, ...extra,
  });
  state.bookings = [
    ...state.bookings,
    mk('SOC-M4X8A', 'natura', 'n-p2', 'R2', -2, 2, { total: 9576, paid: 9576, checklist: { eta: true, id: true } }),
    mk('SOC-V9P3L', 'varkala', 'v-w', 'R1', 12, 19, { total: 24617, paid: 7385, payMode: 'deposit' }),
    mk('SOC-H7K2Q', 'natura', 'n-d4f', 'B3', -21, -16, { total: 4200, paid: 4200 }),
  ];
  // Keep the seeded bookings' own nights clear of generated occupancy, and set up the extension demo:
  // in-stay guest's room R2 is free for 2 more nights, then taken; rooms R1 and R3 are free for a week.
  const clear = (key, a, b) => ({ key, from: d(a), to: d(b), clear: true });
  state.forced = [
    clear('natura:n-p2:R2', -2, 4), { key: 'natura:n-p2:R2', from: d(4), to: d(10) },
    clear('natura:n-p2:R1', 2, 10), clear('natura:n-p2:R3', 2, 10),
    clear('varkala:v-w:R1', 12, 19), clear('natura:n-d4f:B3', -21, -16),
    // a sold-out room type so the "sold out" state can be seen
    ...['B1', 'B2', 'B3', 'B4'].map((u) => ({ key: `palolem:p-d4f:${u}`, from: d(5), to: d(14) })),
  ];
  const ago = (h) => Date.now() - h * 3600e3;
  Object.assign(state.threads, {
    'SOC-M4X8A': [
      { from: 'host', text: 'Welcome to Natura, Ananya! Your courtyard room is ready. Long-table dinner is on Wednesday at 7:30.', at: ago(50), seen: true },
      { from: 'guest', text: 'Thank you! Is there a quiet spot for calls in the mornings?', at: ago(30) },
      { from: 'host', text: 'Yes, the work room upstairs is empty until 11. Grab the corner desk by the window.', at: ago(29), seen: true },
    ],
    'SOC-V9P3L': [{ from: 'host', text: 'Hi Ananya, your work suite is booked. Message us here if you need a monitor or an early check-in.', at: ago(70), seen: false }],
    'SOC-H7K2Q': [{ from: 'host', text: 'Thanks for staying with us! Hope to see you again.', at: ago(380), seen: true }],
  });
  state.seeded = true;
  state.seedDay = TODAY;
  save();
}
seed();
