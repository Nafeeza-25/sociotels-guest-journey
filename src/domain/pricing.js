/**
 * PRICING ENGINE: one function produces every price the guest sees, so the number on the
 * listing card, the summary and the payment button can never disagree.
 *
 * Demo rules (placeholders a property owner would configure):
 *   - Weekly rate:  7+ nights  → 8% off the room charge
 *   - Monthly rate: 28+ nights → 20% off the room charge
 *   - GST: 5% illustrative demo assumption; production tax rules must be configured and verified per property.
 *   - Optional 30% deposit, balance at check-in
 */

export const TAX_RATE = 0.05;
export const DEPOSIT_RATE = 0.3;
export const TIERS = [
  { min: 28, pct: 20, label: 'Monthly rate' },
  { min: 7, pct: 8, label: 'Weekly rate' },
];

export const tierFor = (nights) => TIERS.find((t) => nights >= t.min) || null;

/** Rate plans: the same room sold with different cancellation terms. */
export const RATE_PLANS = {
  flex:  { id: 'flex',  label: 'Free cancellation', short: 'Flexible', pct: 0,  refundable: true,  note: 'Cancel for free until 48 hours before check-in. After that, the first night is charged.' },
  saver: { id: 'saver', label: 'Non-refundable',    short: 'Saver',    pct: 10, refundable: false, note: 'Pay 10% less. Dates can’t be changed and there’s no refund if you cancel.' },
};

/** Meal plans, priced per guest per night. */
export const MEAL_PLANS = {
  none:      { id: 'none',      label: 'Room only',          perGuestNight: 0,   note: 'Kitchen and café on site' },
  breakfast: { id: 'breakfast', label: 'Breakfast included', perGuestNight: 150, note: 'Community breakfast, 8–10 AM' },
};

/** Room charge after the length-of-stay discount, before extras and tax. */
export function roomCharge(nightly, units, nights) {
  const base = nightly * units * nights;
  const tier = tierFor(nights);
  const discount = tier ? Math.round((base * tier.pct) / 100) : 0;
  return { base, discount, net: base - discount, tier };
}

/** What the guest effectively pays per night per unit, tax included. Used for "from ₹x/night". */
export const effectiveNightly = (nightly, nights) =>
  Math.round((roomCharge(nightly, 1, nights).net / nights) * (1 + TAX_RATE));

/**
 * Full quote with itemised lines.
 * input: { room, units, nights, guests, rate, meal, extras: {id: true}, voucher, catalog: { EXTRAS, VOUCHERS }, allowedExtras }
 */
export function quote({ room, units, nights, guests = 1, rate = 'flex', meal = 'none', extras = {}, voucher = '', catalog, allowedExtras = [] }) {
  if (!room || !units || nights < 1) return null;
  const rc = roomCharge(room.price, units, nights);
  const word = room.type === 'dorm' ? (units === 1 ? 'bed' : 'beds') : units === 1 ? 'room' : 'rooms';
  const lines = [{ label: `₹${room.price.toLocaleString('en-IN')} × ${units} ${word} × ${nights} ${nights === 1 ? 'night' : 'nights'}`, amount: rc.base }];
  if (rc.discount) lines.push({ label: `${rc.tier.label} (−${rc.tier.pct}%)`, amount: -rc.discount, kind: 'saving' });
  const plan = RATE_PLANS[rate] || RATE_PLANS.flex;
  const rateOff = Math.round((rc.net * plan.pct) / 100);
  if (rateOff) lines.push({ label: `${plan.label} rate (−${plan.pct}%)`, amount: -rateOff, kind: 'saving' });
  const roomNet = rc.net - rateOff;
  const mp = MEAL_PLANS[meal] || MEAL_PLANS.none;
  const mealTotal = mp.perGuestNight * guests * nights;
  if (mealTotal) lines.push({ label: `${mp.label} (₹${mp.perGuestNight} × ${guests} × ${nights})`, amount: mealTotal });

  let extrasTotal = 0;
  for (const [id, on] of Object.entries(extras)) {
    const ex = catalog.EXTRAS[id];
    if (!on || !ex || !allowedExtras.includes(id)) continue;
    const amt = ex.per === 'guest-night' ? ex.price * guests * nights : ex.per === 'guest' ? ex.price * guests : ex.price;
    extrasTotal += amt;
    lines.push({ label: ex.name, amount: amt });
  }

  const code = String(voucher || '').trim().toUpperCase();
  const v = code && catalog.VOUCHERS[code];
  let voucherOff = 0;
  if (v) {
    voucherOff = Math.min(roomNet + mealTotal + extrasTotal, v.kind === 'percent' ? Math.round((roomNet * v.value) / 100) : v.value);
    lines.push({ label: `Code ${code}`, amount: -voucherOff, kind: 'saving' });
  }

  const taxable = roomNet + mealTotal + extrasTotal - voucherOff;
  const tax = Math.round(taxable * TAX_RATE);
  const total = taxable + tax;
  const savings = rc.discount + rateOff + voucherOff;
  return { nights, units, lines, tax, total, savings, deposit: Math.round(total * DEPOSIT_RATE), tier: rc.tier, plan, meal: mp, perNight: Math.round(total / nights), voucher: v ? { code, ...v } : null };
}

/**
 * STAY-LENGTH NUDGE (anticipating the guest's interest):
 * if adding 1–3 nights reaches the next tier and costs little extra (or even saves money),
 * suggest it. Example: 26 nights at ₹650 = ₹15,548; 28 nights with the monthly rate = ₹14,560.
 */
export function stayNudge(nightly, units, nights) {
  const now = roomCharge(nightly, units, nights).net;
  for (const t of [...TIERS].reverse()) {
    const add = t.min - nights;
    if (add < 1 || add > 3) continue;
    const then = roomCharge(nightly, units, t.min).net;
    const diff = Math.round((then - now) * (1 + TAX_RATE));
    const perNight = Math.round((nightly * units) * (1 + TAX_RATE));
    if (diff < perNight * 0.6) return { addNights: add, tier: t, extraCost: diff };
  }
  return null;
}
