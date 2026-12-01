/* State, availability engine, pricing, bookings, stay extension, chat.
   In production every function in here becomes a backend API (see docs/technical-note.md). */
window.SOC = window.SOC || {};
(function (S) {
  const KEY = 'sociotels.proto.v1';
  const TODAY = S.today();
  const dayIdx = (d) => S.diffDays(TODAY, d);

  /* ================= availability engine =================
     Every sellable unit (a dorm bed or a private room) has a list of blocked day ranges.
     Seeded "other guests" are generated deterministically; real bookings made in the prototype are added on top.
     A stay [checkIn, checkOut) is free only if no block overlaps any night. */
  const forced = {}; // `${prop}:${room}:${unit}` -> [[startIdx,endIdx]] injected so the demo can show extension conflicts
  const seedCache = {};
  function seededBlocks(prop, room, uid) {
    const k = `${prop.id}:${room.id}:${uid}`;
    if (seedCache[k]) return seedCache[k];
    const r = S.rng(S.hash(k)); const out = []; const occ = prop.occupancy;
    let cur = -8 + Math.floor(r() * 6);
    while (cur < 180) {
      const len = 1 + Math.floor(r() * 5); const gapMax = Math.max(1, Math.round(len * ((1 - occ) / occ) * 2));
      const start = cur + Math.floor(r() * gapMax); out.push([start, start + len]); cur = start + len + 1;
    }
    (forced[k] || []).forEach(([a, b]) => { for (let i = out.length - 1; i >= 0; i--) if (out[i][0] < b && a < out[i][1]) out.splice(i, 1); out.push([a, b]); });
    return (seedCache[k] = out);
  }
  const overlap = (a, b, c, d) => a < d && c < b;

  S.isUnitFree = (prop, room, uid, ci, co, ignoreRef) => {
    const a = dayIdx(ci), b = dayIdx(co);
    if (b <= a) return false;
    if (seededBlocks(prop, room, uid).some(([s, e]) => overlap(a, b, s, e))) return false;
    return !S.state.bookings.some((bk) => bk.status !== 'cancelled' && bk.ref !== ignoreRef && bk.propertyId === prop.id && bk.roomId === room.id && bk.units.includes(uid) && overlap(a, b, dayIdx(bk.checkIn), dayIdx(bk.checkOut)));
  };
  S.freeUnits = (prop, room, ci, co, ignoreRef) => S.unitIds(room).filter((u) => S.isUnitFree(prop, room, u, ci, co, ignoreRef));
  S.propertyAvailability = (prop, ci, co) => prop.rooms.map((room) => ({ room, free: S.freeUnits(prop, room, ci, co).length }));
  S.maxExtraNights = (prop, room, uid, from, cap, ref) => { let n = 0; while (n < cap && S.isUnitFree(prop, room, uid, from, S.addDays(from, n + 1), ref)) n++; return n; };
  S.blockedOn = (prop, room, uid, date) => { const i = dayIdx(date); const hit = seededBlocks(prop, room, uid).some(([s, e]) => i >= s && i < e); const bk = S.state.bookings.find((b) => b.status !== 'cancelled' && b.propertyId === prop.id && b.roomId === room.id && b.units.includes(uid) && i >= dayIdx(b.checkIn) && i < dayIdx(b.checkOut)); return bk ? 'guest' : hit ? 'other' : ''; };

  /* ================= pricing ================= */
  S.stayDiscountPct = (n) => (n >= 28 ? 20 : n >= 7 ? 8 : 0);
  S.quote = (d) => {
    const prop = S.getProperty(d.propertyId); const room = prop && S.getRoom(prop, d.roomId);
    if (!prop || !room || !d.checkIn || !d.checkOut) return null;
    const nights = S.diffDays(d.checkIn, d.checkOut); const count = d.units.length; const guests = Math.max(1, d.guests || count);
    const base = room.price * count * nights; const lines = [{ label: `${S.inr(room.price)} × ${S.plural(count, room.type === 'dorm' ? 'bed' : 'room')} × ${S.plural(nights, 'night')}`, amount: base }];
    const pct = S.stayDiscountPct(nights); const stayDisc = Math.round((base * pct) / 100);
    if (stayDisc) lines.push({ label: `${nights >= 28 ? 'Monthly' : 'Weekly'} stay discount (${pct}%)`, amount: -stayDisc });
    let extras = 0;
    Object.entries(d.extras || {}).forEach(([id, on]) => {
      const ex = S.EXTRAS[id]; if (!on || !ex || !prop.extras.includes(id)) return;
      const amt = ex.per === 'guest-night' ? ex.price * guests * nights : ex.per === 'guest' ? ex.price * guests : ex.price;
      extras += amt; lines.push({ label: ex.name, amount: amt });
    });
    let sub = base - stayDisc + extras; let voucher = null, vDisc = 0;
    const v = d.voucher && S.VOUCHERS[String(d.voucher).trim().toUpperCase()];
    if (v) { vDisc = Math.min(sub, v.type === 'percent' ? Math.round(((base - stayDisc) * v.value) / 100) : v.value); voucher = v; lines.push({ label: `Voucher ${String(d.voucher).toUpperCase()}`, amount: -vDisc }); }
    const taxable = sub - vDisc; const tax = Math.round(taxable * S.TAX_RATE); const total = taxable + tax;
    return { nights, lines, tax, total, voucher, deposit: Math.round(total * 0.3), propertyName: prop.name };
  };

  /* ================= state ================= */
  const newDraft = () => ({ propertyId: null, roomId: null, units: [], guests: 1, extras: {}, voucher: '', guest: {}, holdUntil: null, payMode: 'full' });
  const defaults = () => ({ search: { dest: '', checkIn: S.addDays(TODAY, 7), checkOut: S.addDays(TODAY, 10), guests: 1, stay: 'short' }, draft: newDraft(), bookings: [], reviews: [], threads: {}, compare: [], seeded: false });
  S.state = Object.assign(defaults(), S.store.get(KEY, {}));
  S.save = () => S.store.set(KEY, S.state);
  S.resetDemo = () => { S.store.del(KEY); location.hash = '#/'; location.reload(); };

  function seedDemo() {
    if (S.state.seeded) return;
    const mk = (ref, propertyId, roomId, uid, ci, co, guests, extra) => ({ ref, propertyId, roomId, units: [uid], checkIn: S.addDays(TODAY, ci), checkOut: S.addDays(TODAY, co), guests, status: 'confirmed', guest: { name: 'Demo Guest', email: 'demo@example.com', phone: '+91 90000 00000', gender: 'female' }, extras: {}, voucher: '', total: 0, paid: 0, payMode: 'full', createdAt: S.addDays(TODAY, ci - 14) + 'T10:00:00', ...extra });
    const list = [mk('SOC-DEMO01', 'natura', 'n-d6', 'B3', -24, -20, 1, { stayLabel: 'completed' }), mk('SOC-DEMO02', 'natura', 'n-p2', 'R2', -1, 3, 2), mk('SOC-DEMO03', 'hampi', 'h-p2', 'R1', 9, 12, 2)];
    list.forEach((b) => { const q = S.quote(b); b.total = q.total; b.paid = q.total; });
    S.state.bookings = list; S.state.seeded = true;
    S.state.threads['SOC-DEMO02'] = [{ from: 'property', text: 'Welcome to Natura! Your room is ready. Breakfast is 8–10 AM and the community dinner is on Wednesday.', at: Date.now() - 36e5 * 20 }];
    S.save();
  }
  const forceBlock = (propId, roomId, uid, startIdx, endIdx) => { (forced[`${propId}:${roomId}:${uid}`] = forced[`${propId}:${roomId}:${uid}`] || []).push([startIdx, endIdx]); };
  forceBlock('natura', 'n-p2', 'R2', 5, 9);      // demo: in-stay guest can extend 2 nights, then conflict
  forceBlock('hampi', 'h-p2', 'R1', 14, 19);     // demo: upcoming guest can extend 2 nights, then conflict
  ['R1', 'R2', 'R3'].forEach((u) => forceBlock('varkala', 'v-w', u, 5, 15));              // demo: a sold-out room type
  ['B1', 'B2', 'B3', 'B4'].forEach((u) => forceBlock('palolem', 'p-d4f', u, 6, 13));     // demo: sold-out female dorm
  seedDemo();

  /* ================= bookings ================= */
  S.statusOf = (b) => (b.status === 'cancelled' ? 'cancelled' : TODAY >= b.checkOut ? 'completed' : TODAY >= b.checkIn ? 'in-stay' : 'upcoming');
  S.getBooking = (ref) => S.state.bookings.find((b) => b.ref === ref);
  S.newRef = () => 'SOC-' + Math.random().toString(36).slice(2, 8).toUpperCase();

  S.startHold = () => { S.state.draft.holdUntil = Date.now() + 10 * 60 * 1000; S.save(); };
  S.holdLeft = () => (S.state.draft.holdUntil ? Math.max(0, S.state.draft.holdUntil - Date.now()) : 0);

  S.confirmBooking = (paid, method) => {
    const d = S.state.draft; const prop = S.getProperty(d.propertyId); const room = S.getRoom(prop, d.roomId);
    const s = S.state.search;
    // final server-side style re-check: another guest may have taken the bed while this guest was paying
    const stillFree = d.units.every((u) => S.isUnitFree(prop, room, u, s.checkIn, s.checkOut));
    if (!stillFree) return { ok: false, reason: 'unavailable' };
    const q = S.quote({ ...d, checkIn: s.checkIn, checkOut: s.checkOut });
    const v = d.voucher && S.VOUCHERS[d.voucher.trim().toUpperCase()];
    const b = { ref: S.newRef(), propertyId: d.propertyId, roomId: d.roomId, units: d.units.slice(), checkIn: s.checkIn, checkOut: s.checkOut, guests: d.guests, status: 'confirmed', guest: { ...d.guest }, extras: { ...d.extras }, voucher: v ? d.voucher.trim().toUpperCase() : '', partner: v && v.partner, total: q.total, paid, payMode: d.payMode, method, createdAt: new Date().toISOString() };
    S.state.bookings.unshift(b);
    S.state.threads[b.ref] = [{ from: 'property', text: `Hi ${b.guest.name.split(' ')[0]}! Your stay at ${prop.name} is confirmed. Message us here for early check-in, directions or anything else.`, at: Date.now() }];
    S.state.draft = newDraft(); S.save();
    return { ok: true, booking: b };
  };
  S.cancelBooking = (ref) => { const b = S.getBooking(ref); if (b) { b.status = 'cancelled'; S.save(); } };

  /* Stay extension: try same unit; else report the longest possible and alternatives. */
  S.tryExtend = (ref, nights) => {
    const b = S.getBooking(ref); const prop = S.getProperty(b.propertyId); const room = S.getRoom(prop, b.roomId);
    const newOut = S.addDays(b.checkOut, nights); const uid = b.units[0];
    const sameFree = b.units.every((u) => S.isUnitFree(prop, room, u, b.checkOut, newOut, ref));
    const maxSame = Math.min(...b.units.map((u) => S.maxExtraNights(prop, room, u, b.checkOut, nights, ref)));
    const alt = []; // other units of the same room type free for the whole extension
    S.freeUnits(prop, room, b.checkOut, newOut, ref).filter((u) => !b.units.includes(u)).slice(0, b.units.length > 1 ? 0 : 3).forEach((u) => alt.push(u));
    const priceFor = (n) => Math.round(room.price * b.units.length * n * (1 + S.TAX_RATE));
    return { sameFree, maxSame, alt, newOut, price: priceFor(nights), priceMax: priceFor(maxSame), room, prop, uid };
  };
  S.applyExtension = (ref, nights, switchUnit) => {
    const b = S.getBooking(ref); const prev = b.checkOut; const newOut = S.addDays(b.checkOut, nights);
    if (switchUnit) { b.segments = (b.segments || []).concat([{ unit: b.units[0], from: b.checkIn, to: prev }]); b.units = [switchUnit]; }
    b.checkOut = newOut; const room = S.getRoom(S.getProperty(b.propertyId), b.roomId); const add = Math.round(room.price * b.units.length * nights * (1 + S.TAX_RATE));
    b.total += add; b.paid += add; b.extended = (b.extended || 0) + nights;
    (S.state.threads[ref] = S.state.threads[ref] || []).push({ from: 'system', text: `Stay extended by ${S.plural(nights, 'night')} until ${S.fmtDate(newOut)}${switchUnit ? ` (moved to ${S.unitLabel(room, switchUnit)} for the extra nights)` : ''}.`, at: Date.now() });
    S.save(); return add;
  };

  /* ================= reviews ================= */
  S.reviewsFor = (propId) => {
    const p = S.getProperty(propId); const r = S.rng(S.hash(propId));
    const seed = S.REVIEWS_SEED.map((x, i) => ({ name: x[0], stars: x[1], text: x[2], tag: x[3], when: `${1 + Math.floor(r() * 5)} months ago`, seed: true }));
    return S.state.reviews.filter((v) => v.propertyId === propId).map((v) => ({ ...v, when: 'Just now' })).concat(seed);
  };
  S.ratingFor = (p) => { const mine = S.state.reviews.filter((v) => v.propertyId === p.id); const n = p.reviewCount + mine.length; return { avg: ((p.rating * p.reviewCount + mine.reduce((a, v) => a + v.overall, 0)) / n).toFixed(1), n }; };
  S.addReview = (ref, rev) => { const b = S.getBooking(ref); S.state.reviews.unshift({ ...rev, propertyId: b.propertyId, name: b.guest.name }); b.reviewed = true; S.save(); };

  /* ================= chat (simulated property replies) ================= */
  const replies = [
    [/early|check.?in/i, (p) => `Standard check-in is ${p.checkIn}. If your room is ready earlier we'll message you. Bags can always be stored free of charge.`],
    [/late|arriv|night/i, () => 'Late arrivals are fine - our front desk is staffed until midnight. Share your ETA and we will keep your key-card ready.'],
    [/direction|reach|where|map|auto|taxi/i, (p) => `${p.note} We can also arrange a pickup - add it from your booking or just ask us here.`],
    [/breakfast|food|eat|veg/i, () => 'Community breakfast runs 8–10 AM. Vegetarian and vegan options are always available.'],
    [/wifi|work|laptop|desk/i, () => 'Wi-Fi is suitable for video calls and there is a quiet co-working corner. Power backup is available.'],
    [/extend|extra night|stay longer/i, () => 'Happy to help! Use the "Extend stay" tab in your booking to check availability instantly.'],
    [/cancel|refund/i, () => 'Free cancellation up to 48 hours before check-in. Use "Cancel booking" on the overview tab.'],
  ];
  S.autoReply = (booking, text) => { const p = S.getProperty(booking.propertyId); const hit = replies.find(([re]) => re.test(text)); return hit ? hit[1](p) : 'Thanks for your message! Our team will reply shortly. For urgent help, tap "Open in WhatsApp".'; };
  S.sendMessage = (ref, text) => { const t = (S.state.threads[ref] = S.state.threads[ref] || []); t.push({ from: 'guest', text, at: Date.now() }); S.save(); };
  S.replyMessage = (ref, text) => { const b = S.getBooking(ref); (S.state.threads[ref] = S.state.threads[ref] || []).push({ from: 'property', text: S.autoReply(b, text), at: Date.now() }); S.save(); };

  /* ================= calendar file ================= */
  S.icsFor = (b) => {
    const p = S.getProperty(b.propertyId); const f = (d) => d.replace(/-/g, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sociotels//Prototype//EN', 'BEGIN:VEVENT', `UID:${b.ref}@sociotels.demo`, `DTSTAMP:${f(TODAY)}T000000Z`, `DTSTART;VALUE=DATE:${f(b.checkIn)}`, `DTEND;VALUE=DATE:${f(b.checkOut)}`, `SUMMARY:Stay at ${p.name}`, `LOCATION:${p.area}\\, ${p.city}`, `DESCRIPTION:Booking ${b.ref}. Check-in ${p.checkIn}\\, check-out ${p.checkOut}.`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  };
  S.TODAY = TODAY; S.dayIdx = dayIdx;
})(window.SOC);
