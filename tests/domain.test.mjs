// Unit tests for the booking engine. Run:  node --test tests/
// No browser and no dependencies: the domain layer is pure JavaScript.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, nightsBetween, eachNight } from '../src/core/dates.js';
import { PROPERTIES, EXTRAS, VOUCHERS, getProperty } from '../src/data/catalog.js';
import { createInventory } from '../src/domain/inventory.js';
import { quote, stayNudge, tierFor, effectiveNightly, TAX_RATE } from '../src/domain/pricing.js';
import { parseTrip, matchesDest } from '../src/domain/intent.js';
import { fitFor } from '../src/domain/fit.js';
import { extensionOptions, applyExtension, statusOf, nextAction } from '../src/domain/bookings.js';
import { unitInfo, unitIds } from '../src/domain/units.js';
import { eventsDuring } from '../src/domain/community.js';
import { html, raw } from '../src/core/html.js';
import { unitsNeeded, defaultSplit, checkSplit } from '../src/domain/occupancy.js';
import { holdIsActiveForDraft, holdSelectionFor } from '../src/domain/holds.js';

const TODAY = '2026-11-29';
const natura = getProperty('natura');
const room = natura.rooms.find((r) => r.id === 'n-p2');
const catalog = { EXTRAS, VOUCHERS };

function setup(bookings = [], forced = []) {
  return createInventory({ getBookings: () => bookings, getForced: () => forced });
}

test('dates: nights and ranges', () => {
  assert.equal(nightsBetween('2026-12-30', '2027-01-02'), 3);
  assert.deepEqual(eachNight('2026-12-01', '2026-12-03'), ['2026-12-01', '2026-12-02']);
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
});

test('inventory: a booked unit is not free on overlapping nights, free on adjacent ones', () => {
  const ci = addDays(TODAY, 10), co = addDays(TODAY, 13);
  const clear = [{ key: 'natura:n-p2:R1', from: addDays(TODAY, 5), to: addDays(TODAY, 20), clear: true }];
  const bookings = [{ ref: 'A', propertyId: 'natura', status: 'confirmed', allocations: [{ roomId: 'n-p2', unit: 'R1', from: ci, to: co }] }];
  const inv = setup(bookings, clear);
  assert.equal(inv.isUnitFree(natura, room, 'R1', ci, co), false);
  assert.equal(inv.isUnitFree(natura, room, 'R1', addDays(ci, 2), addDays(co, 2)), false, 'partial overlap');
  assert.equal(inv.isUnitFree(natura, room, 'R1', co, addDays(co, 2)), true, 'checkout day is free for the next guest');
  assert.equal(inv.isUnitFree(natura, room, 'R1', addDays(ci, -2), ci), true, 'checkin day morning is free');
  assert.equal(inv.isUnitFree(natura, room, 'R1', ci, co, 'A'), true, 'ignoring own booking (for extensions)');
});

test('inventory: cancelled bookings release the unit', () => {
  const ci = addDays(TODAY, 10), co = addDays(TODAY, 13);
  const clear = [{ key: 'natura:n-p2:R1', from: ci, to: co, clear: true }];
  const inv = setup([{ ref: 'A', propertyId: 'natura', status: 'cancelled', allocations: [{ roomId: 'n-p2', unit: 'R1', from: ci, to: co }] }], clear);
  assert.equal(inv.isUnitFree(natura, room, 'R1', ci, co), true);
});

test('inventory: external occupancy is deterministic', () => {
  const a = setup().roomAvailability(natura, addDays(TODAY, 3), addDays(TODAY, 6)).map((x) => x.free.length);
  const b = setup().roomAvailability(natura, addDays(TODAY, 3), addDays(TODAY, 6)).map((x) => x.free.length);
  assert.deepEqual(a, b);
});

test('inventory: keep horizon stops at the next block', () => {
  const co = addDays(TODAY, 4);
  const forced = [
    { key: 'natura:n-p2:R2', from: TODAY, to: addDays(TODAY, 6), clear: true },
    { key: 'natura:n-p2:R2', from: addDays(TODAY, 6), to: addDays(TODAY, 9) },
  ];
  assert.equal(setup([], forced).keepHorizon(natura, room, 'R2', co), 2);
});

test('pricing: weekly and monthly tiers, extras, voucher, tax', () => {
  assert.equal(tierFor(6), null);
  assert.equal(tierFor(7).pct, 8);
  assert.equal(tierFor(30).pct, 20);
  const dorm = natura.rooms[0]; // 650/night
  const q = quote({ room: dorm, units: 1, nights: 7, guests: 1, meal: 'breakfast', voucher: 'welcome10', catalog, allowedExtras: natura.extras });
  // 4550 - 8% (364) = 4186; breakfast 7*150 = 1050; voucher 10% of 4186 = 419; taxable 4817
  assert.equal(q.lines[0].amount, 4550);
  assert.equal(q.savings, 364 + 419);
  assert.equal(q.tax, Math.round(4817 * TAX_RATE));
  assert.equal(q.total, 4817 + Math.round(4817 * TAX_RATE));
  assert.equal(q.deposit, Math.round(q.total * 0.3));
});

test('pricing: invalid voucher and disallowed extras are ignored', () => {
  const dorm = natura.rooms[0];
  const base = quote({ room: dorm, units: 1, nights: 2, catalog, allowedExtras: [] });
  const q = quote({ room: dorm, units: 1, nights: 2, extras: { desk: true }, voucher: 'NOPE', catalog, allowedExtras: [] });
  assert.equal(q.total, base.total);
});

test('pricing: stay nudge suggests reaching a cheaper tier', () => {
  const n6 = stayNudge(650, 1, 6);
  assert.equal(n6.addNights, 1);
  const n26 = stayNudge(650, 1, 26);
  assert.ok(n26.extraCost < 0, 'staying 28 nights is cheaper than 26');
  assert.equal(stayNudge(650, 1, 3), null);
  assert.ok(effectiveNightly(650, 30) < effectiveNightly(650, 2));
});

test('intent: parses destination, duration, budget, purposes', () => {
  const p = parseTrip('Quiet place in Kerala to work for 3 weeks under 1500', TODAY);
  assert.equal(p.dest, 'Kerala');
  assert.equal(p.nights, 21);
  assert.equal(p.budget, 1500);
  assert.deepEqual(p.purposes.sort(), ['quiet', 'work']);
  const q = parseTrip('two of us in pondy this weekend, budget 2k', TODAY);
  assert.equal(q.dest, 'Puducherry');
  assert.equal(q.guests, 2);
  assert.equal(q.budget, 2000);
  assert.ok(q.checkIn > TODAY);
  assert.equal(parseTrip('solo female traveller, a month in goa', TODAY).nights, 30);
  assert.equal(parseTrip('solo female traveller, a month in goa', TODAY).women, true);
  assert.ok(matchesDest(getProperty('varkala'), 'Kerala'));
  assert.ok(!matchesDest(getProperty('hampi'), 'Kerala'));
});

test('fit: a work trip ranks the work-ready house above the party beach house', () => {
  const inv = setup();
  const trip = { purposes: ['work'], nights: 14, guests: 1 };
  const ci = addDays(TODAY, 20), co = addDays(TODAY, 34);
  const score = (id) => fitFor(getProperty(id), trip, inv.roomAvailability(getProperty(id), ci, co)).score;
  assert.ok(score('varkala') > score('palolem'));
  const f = fitFor(getProperty('varkala'), trip, inv.roomAvailability(getProperty('varkala'), ci, co));
  assert.ok(f.reasons.some((r) => /Mbps/.test(r)));
});

test('extension: same bed if free, otherwise longest stay and alternatives', () => {
  const ci = addDays(TODAY, -2), co = addDays(TODAY, 2);
  const forced = [
    { key: 'natura:n-p2:R2', from: ci, to: addDays(TODAY, 4), clear: true },
    { key: 'natura:n-p2:R2', from: addDays(TODAY, 4), to: addDays(TODAY, 10) },
    { key: 'natura:n-p2:R1', from: co, to: addDays(TODAY, 10), clear: true },
  ];
  const b = { ref: 'X', propertyId: 'natura', guests: 1, status: 'confirmed', checkIn: ci, checkOut: co, total: 1000, paid: 1000, allocations: [{ roomId: 'n-p2', unit: 'R2', from: ci, to: co }] };
  const inv = setup([b], forced);
  const ok = extensionOptions({ inventory: inv, booking: b, property: natura, extra: 2 });
  assert.ok(ok.sameBed);
  const conflict = extensionOptions({ inventory: inv, booking: b, property: natura, extra: 5 });
  assert.equal(conflict.sameBed, null);
  assert.equal(conflict.maxSame.nights, 2);
  assert.ok(conflict.switchTo.some((s) => s.unit === 'R1'));
  applyExtension(b, 5, 500, { roomId: 'n-p2', unit: 'R1' });
  assert.equal(b.checkOut, addDays(co, 5));
  assert.equal(b.allocations.length, 2);
  assert.equal(inv.isUnitFree(natura, room, 'R1', co, addDays(co, 5)), false, 'new allocation now blocks R1');
});

test('status and next action', () => {
  const b = { checkIn: addDays(TODAY, -2), checkOut: addDays(TODAY, 1), status: 'confirmed' };
  assert.equal(statusOf(b, TODAY), 'in-stay');
  assert.equal(nextAction(b, TODAY, { keep: 3, unitWord: 'room' }).tab, 'extend');
  assert.equal(statusOf({ ...b, status: 'cancelled' }, TODAY), 'cancelled');
  assert.equal(nextAction({ checkIn: addDays(TODAY, -9), checkOut: addDays(TODAY, -3), status: 'confirmed' }, TODAY, {}).tab, 'feedback');
});

test('units and events', () => {
  const dorm = natura.rooms[0];
  assert.deepEqual(unitIds(dorm).slice(0, 2), ['B1', 'B2']);
  assert.equal(unitInfo(dorm, 'B1').position, 'lower');
  assert.equal(unitInfo(dorm, 'B4').label, 'Bunk 2 · upper');
  assert.ok(eventsDuring(natura, TODAY, addDays(TODAY, 7)).length >= 4);
});

test('html: interpolated text is escaped, raw is not', () => {
  assert.equal(String(html`<p>${'<script>x</script>'}</p>`), '<p>&lt;script&gt;x&lt;/script&gt;</p>');
  assert.equal(String(html`<p>${raw('<b>ok</b>')}${false}${null}${[1, 2]}</p>`), '<p><b>ok</b>12</p>');
  assert.equal(String(html`<b aria-pressed="${false}" data-x="${true}">${true}</b>`), '<b aria-pressed="false" data-x="true"></b>');
});

test('catalogue sanity: every room has units and a price', () => {
  for (const p of PROPERTIES) for (const r of p.rooms) assert.ok(r.units > 0 && r.price > 0, `${p.id}/${r.id}`);
});

test('pricing: non-refundable rate is 10% off the room charge only', () => {
  const dorm = natura.rooms[0];
  const flex = quote({ room: dorm, units: 1, nights: 2, catalog });
  const saver = quote({ room: dorm, units: 1, nights: 2, rate: 'saver', catalog });
  assert.equal(flex.total - saver.total, 130 + Math.round(1300 * TAX_RATE) - Math.round(1170 * TAX_RATE));
  assert.equal(saver.plan.refundable, false);
  const meal = quote({ room: dorm, units: 1, nights: 2, guests: 1, meal: 'breakfast', catalog });
  assert.equal(meal.total - flex.total, Math.round(300 * (1 + TAX_RATE)));
});

test('occupancy: dorms are adults-only, private rooms respect sleeps and need an adult each', () => {
  const dorm = natura.rooms[0], dbl = natura.rooms.find((r) => r.id === 'n-p2');
  assert.equal(unitsNeeded(dorm, { adults: 3, children: 0, rooms: 1 }), 3);
  assert.equal(unitsNeeded(dorm, { adults: 2, children: 1, rooms: 1 }), null);
  assert.equal(unitsNeeded(dbl, { adults: 2, children: 1, rooms: 1 }), 2, '3 people need 2 doubles');
  assert.equal(unitsNeeded(dbl, { adults: 1, children: 2, rooms: 1 }), null, 'two rooms but only one adult');
  assert.deepEqual(defaultSplit(2, 2, 1), [{ adults: 1, children: 1 }, { adults: 1, children: 0 }]);
  assert.equal(checkSplit([{ adults: 2, children: 1 }], dbl, 2, 1), 'Room 1 sleeps up to 2.');
  assert.equal(checkSplit([{ adults: 1, children: 1 }, { adults: 1, children: 0 }], dbl, 2, 1), '');
});

test('hold: same active allocation keeps its expiry across checkout choices and back navigation', () => {
  const now = 1_800_000_000_000;
  const draft = {
    propertyId: 'natura', roomId: 'n-d6m', units: ['B3'],
    checkIn: '2026-12-08', checkOut: '2026-12-11', holdUntil: now + 4 * 60e3,
    meal: 'none', rate: 'flex',
  };
  draft.holdSelection = holdSelectionFor(draft);
  assert.equal(holdIsActiveForDraft(draft, now), true);
  assert.equal(holdIsActiveForDraft({ ...draft, meal: 'breakfast', rate: 'saver' }, now), true);
  assert.equal(holdIsActiveForDraft({ ...draft, units: ['B2'] }, now), false);
  assert.equal(holdIsActiveForDraft({ ...draft, checkOut: '2026-12-12' }, now), false);
  assert.equal(holdIsActiveForDraft(draft, draft.holdUntil), false);
});
