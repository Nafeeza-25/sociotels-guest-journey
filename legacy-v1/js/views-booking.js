/* Views: room & bed selection, guest details, payment, confirmation. */
window.SOC = window.SOC || {};
(function (S) {
  const { esc, icon, inr } = S;
  const V = S.views;
  const draft = () => S.state.draft;
  const ctx = () => { const d = draft(); const prop = d.propertyId && S.getProperty(d.propertyId); const room = prop && S.getRoom(prop, d.roomId); return prop && room ? { d, prop, room } : null; };
  const dq = () => { const s = S.state.search; return S.quote({ ...draft(), checkIn: s.checkIn, checkOut: s.checkOut }); };
  S.currentQuote = dq;
  const noDraft = () => `<section class="wrap sec"><div class="empty card">${icon('bed')}<h2>Your booking session expired</h2><p>Choose a property and room to start again.</p><a class="btn" href="#/search">Find a stay</a></div></section>`;

  /* ---------- 1. room + bed selection ---------- */
  V.select = () => {
    const c = ctx(); if (!c) return noDraft(); const { d, prop, room } = c; const s = S.state.search; const nights = S.diffDays(s.checkIn, s.checkOut);
    const free = S.freeUnits(prop, room, s.checkIn, s.checkOut);
    d.units = d.units.filter((u) => free.includes(u)); // drop selections that stopped being available after a date change
    if (room.type === 'private' && d.units.length === 0) d.units = free.slice(0, Math.min(free.length, Math.ceil(s.guests / room.capacity)));
    d.guests = room.type === 'dorm' ? Math.max(d.units.length, 1) : s.guests;
    const need = room.type === 'dorm' ? s.guests : Math.ceil(s.guests / room.capacity);
    const all = S.unitIds(room);
    const bunks = room.type === 'dorm' ? Array.from({ length: Math.ceil(all.length / 2) }, (_, i) => all.slice(i * 2, i * 2 + 2)) : [];
    const ok = room.type === 'dorm' ? d.units.length === s.guests : d.units.length >= need && d.units.length <= free.length;
    return `<section class="wrap sec">${S.stepper(0)}<a class="back" href="#/property/${prop.id}">${icon('left')} Back to ${esc(prop.name)}</a>
      <div class="book-layout"><div class="main">
        <div class="card pad"><h2>Choose your ${room.type === 'dorm' ? 'bed' + (s.guests > 1 ? 's' : '') : 'room'}</h2>
          <div class="chips room-switch" role="tablist" aria-label="Room type">${prop.rooms.map((r) => `<button class="chip btn-chip ${r.id === room.id ? 'on' : ''}" data-switch-room="${r.id}">${esc(r.name)}</button>`).join('')}</div>
          ${S.searchForm({ compact: true, noDest: true, label: 'Change dates' })}
          ${room.gender === 'female' ? `<p class="note pink">${icon('shield')} This is a female-only dorm. We ask guests to confirm this on the next step.</p>` : ''}
          ${room.type === 'dorm' ? `<p class="muted">Pick ${S.plural(s.guests, 'bed')} for ${S.plural(nights, 'night')}. <strong data-sel-count>${d.units.length} of ${s.guests} selected</strong></p>
            <div class="legend"><span><i class="bed free"></i>Available</span><span><i class="bed sel"></i>Your pick</span><span><i class="bed taken"></i>Taken</span></div>
            <div class="bedmap" role="group" aria-label="Bed map">${bunks.map((b, i) => `<div class="bunk"><div class="bunk-label">Bunk ${i + 1}</div>${b.slice().reverse().map((u) => { const isFree = free.includes(u); const sel = d.units.includes(u); const pos = Number(u.slice(1)) % 2 ? 'Lower' : 'Upper'; return `<button class="bed ${sel ? 'sel' : isFree ? 'free' : 'taken'}" data-bed="${u}" ${isFree ? '' : 'disabled'} aria-pressed="${sel}" aria-label="${S.unitLabel(room, u)} ${isFree ? (sel ? 'selected' : 'available') : 'taken'}">${S.icons.bed}<span>${pos}</span></button>`; }).join('')}</div>`).join('')}</div>
            <p class="muted small-text">${free.length} of ${all.length} beds are free for your dates. ${free.length <= 2 && free.length > 0 ? '<strong class="urgent">Almost full - book soon.</strong>' : ''}</p>`
        : `<p class="muted">${free.length} ${free.length === 1 ? 'room' : 'rooms'} free · sleeps ${room.capacity} each</p>
            <div class="qty"><span>Number of rooms</span><div class="row gap"><button class="btn ghost small" data-qty="-1" aria-label="Fewer rooms" ${d.units.length <= Math.max(1, need) ? 'disabled' : ''}>${icon('minus')}</button><strong data-qty-val>${d.units.length}</strong><button class="btn ghost small" data-qty="1" aria-label="More rooms" ${d.units.length >= free.length ? 'disabled' : ''}>${icon('plus')}</button></div></div>
            ${d.units.length < need ? `<p class="note warn">${icon('alert')} ${S.plural(s.guests, 'guest')} need at least ${S.plural(need, 'room')}, but only ${free.length} ${free.length === 1 ? 'is' : 'are'} free. Try other dates.</p>` : ''}`}
          ${free.length === 0 ? `<div class="note warn">${icon('alert')} Nothing is free for these dates. <a href="#/property/${prop.id}">Try different dates</a> or <a href="#/search?dest=${encodeURIComponent(prop.city)}">see other stays in ${esc(prop.city)}</a>.</div>` : ''}
        </div></div>
        ${S.summaryCard(dq(), d, { extra: `<button class="btn block" data-continue-select ${ok ? '' : 'disabled'}>${ok ? 'Continue to details' : room.type === 'dorm' ? `Select ${S.plural(s.guests - d.units.length, 'more bed')}` : 'Choose a room'} ${ok ? icon('arrow') : ''}</button><p class="muted small-text">You won't be charged yet. We hold your selection for 10 minutes once you continue.</p>` })}
      </div></section>`;
  };

  /* ---------- 2. guest details ---------- */
  V.details = () => {
    const c = ctx(); if (!c) return noDraft(); const { d, prop, room } = c; if (!d.units.length) return V.select();
    if (!d.holdUntil) S.startHold(); const g = d.guest;
    const fld = (n, label, type, ph, extra) => `<label class="f ${extra && extra.cls || ''}"><span>${label}</span><input name="${n}" type="${type || 'text'}" value="${esc(g[n] || '')}" placeholder="${ph || ''}" data-guest autocomplete="${(extra && extra.ac) || 'off'}" ${(extra && extra.attrs) || ''}><em class="err" data-err="${n}" hidden></em></label>`;
    return `<section class="wrap sec">${S.stepper(1)}${S.holdBar()}<a class="back" href="#/select">${icon('left')} Back to ${room.type === 'dorm' ? 'beds' : 'rooms'}</a>
      <div class="book-layout"><div class="main"><form class="card pad" data-details-form novalidate><h2>Who's staying?</h2><p class="muted">Lead guest details. The property uses these for check-in and booking updates.</p>
        <div class="two">${fld('name', 'Full name (as on ID)', 'text', 'e.g. Asha Raman', { ac: 'name' })}${fld('email', 'Email', 'email', 'you@example.com', { ac: 'email' })}${fld('phone', 'Mobile / WhatsApp', 'tel', '+91 98765 43210', { ac: 'tel' })}
          <label class="f"><span>Gender ${room.gender === 'female' ? '(required for female-only dorm)' : ''}</span><select name="gender" data-guest><option value="">Select</option>${[['female', 'Female'], ['male', 'Male'], ['other', 'Other / prefer not to say']].map(([v, l]) => `<option value="${v}" ${g.gender === v ? 'selected' : ''}>${l}</option>`).join('')}</select><em class="err" data-err="gender" hidden></em></label>
          <label class="f"><span>Purpose of stay</span><select name="purpose" data-guest>${['Leisure / backpacking', 'Workation / remote work', 'Event or course', 'Relocating / extended stay'].map((v) => `<option ${g.purpose === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="f"><span>Expected arrival</span><select name="arrival" data-guest>${['Before 12 PM', '12 – 3 PM', '3 – 6 PM', '6 – 10 PM', 'After 10 PM'].map((v) => `<option ${g.arrival === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <label class="f"><span>Special requests (optional)</span><textarea name="notes" rows="2" data-guest placeholder="Lower bunk, quiet floor, dietary needs…">${esc(g.notes || '')}</textarea></label>
        <h3>Make it yours</h3><div class="extras">${prop.extras.map((id) => { const x = S.EXTRAS[id]; return `<label class="extra ${d.extras[id] ? 'on' : ''}"><input type="checkbox" data-extra="${id}" ${d.extras[id] ? 'checked' : ''}>${icon(x.icon)}<span><strong>${x.name}</strong><small>${x.note}</small></span><b>${inr(x.price)}</b></label>`; }).join('')}</div>
        <h3>Voucher or partner code</h3><div class="voucher"><input name="voucher" value="${esc(d.voucher || '')}" placeholder="Try WELCOME10" aria-label="Voucher code" data-voucher-input><button type="button" class="btn ghost" data-apply-voucher>Apply</button></div><p class="v-msg small-text" data-voucher-msg></p>
        <label class="chk"><input type="checkbox" name="terms" data-guest-check ${g.terms ? 'checked' : ''}> I agree to the house rules and the cancellation policy (free until 48 hours before check-in) and will carry a valid photo ID.</label><em class="err" data-err="terms" hidden></em>
        <button class="btn big" type="submit">Continue to payment ${icon('arrow')}</button></form></div>
        ${S.summaryCard(dq(), d)}</div></section>`;
  };

  S.validateDetails = () => {
    const c = ctx(); const g = draft().guest; const e = {};
    if (!g.name || g.name.trim().length < 2) e.name = 'Enter the name on your photo ID.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g.email || '')) e.email = 'Enter a valid email so we can send your confirmation.';
    const digits = (g.phone || '').replace(/\D/g, ''); if (digits.length < 10 || digits.length > 13) e.phone = 'Enter a 10-digit mobile number (with country code if outside India).';
    if (!g.gender) e.gender = 'Please select an option.';
    if (c && c.room.gender === 'female' && g.gender && g.gender !== 'female') e.gender = 'This dorm is for female guests only. Choose a mixed dorm or private room instead.';
    if (!g.terms) e.terms = 'Please accept to continue.';
    return e;
  };

  /* ---------- 3. payment (simulated gateway) ---------- */
  V.payment = () => {
    const c = ctx(); if (!c) return noDraft(); const { d } = c; if (!d.units.length || !d.guest.name) return V.details(); const q = dq(); const due = d.payMode === 'deposit' ? q.deposit : q.total;
    return `<section class="wrap sec">${S.stepper(2)}${S.holdBar()}<a class="back" href="#/details">${icon('left')} Back to details</a>
      <div class="book-layout"><div class="main"><form class="card pad" data-pay-form novalidate><h2>Payment</h2>
        <p class="note info">${icon('info')} <span><strong>Simulated checkout.</strong> No real payment is taken. In production this screen is replaced by a hosted gateway (e.g. Razorpay or Cashfree) so card details never touch Sociotels servers.</span></p>
        <div class="paymode"><label class="${d.payMode === 'full' ? 'on' : ''}"><input type="radio" name="payMode" value="full" ${d.payMode === 'full' ? 'checked' : ''}><span><strong>Pay in full</strong><small>${inr(q.total)} now</small></span></label>
          <label class="${d.payMode === 'deposit' ? 'on' : ''}"><input type="radio" name="payMode" value="deposit" ${d.payMode === 'deposit' ? 'checked' : ''}><span><strong>Pay 30% to reserve</strong><small>${inr(q.deposit)} now · ${inr(q.total - q.deposit)} at check-in</small></span></label></div>
        <div class="tabs" role="tablist"><button type="button" class="${d.method !== 'card' ? 'on' : ''}" data-paytab="upi">${icon('phone')} UPI</button><button type="button" class="${d.method === 'card' ? 'on' : ''}" data-paytab="card">${icon('card')} Card</button></div>
        <div data-pane="upi" ${d.method === 'card' ? 'hidden' : ''}><label class="f"><span>UPI ID</span><input name="upi" placeholder="name@bank" autocomplete="off"><em class="err" data-err="upi" hidden></em></label><p class="muted small-text">Demo: any ID like <code>test@upi</code> succeeds.</p></div>
        <div data-pane="card" ${d.method === 'card' ? '' : 'hidden'}><div class="two"><label class="f span2"><span>Card number</span><input name="cardno" inputmode="numeric" placeholder="1234 5678 9012 3456" autocomplete="off"><em class="err" data-err="cardno" hidden></em></label>
          <label class="f"><span>Expiry (MM/YY)</span><input name="exp" placeholder="MM/YY" maxlength="5" autocomplete="off"><em class="err" data-err="exp" hidden></em></label><label class="f"><span>CVV</span><input name="cvv" inputmode="numeric" placeholder="123" maxlength="4" autocomplete="off"><em class="err" data-err="cvv" hidden></em></label></div>
          <p class="muted small-text">Demo: <code>4111 1111 1111 1111</code> succeeds · <code>4000 0000 0000 0002</code> simulates a declined card.</p></div>
        <p class="pay-err note warn" data-pay-err hidden></p>
        <button class="btn big" type="submit" data-pay-btn>Pay ${inr(due)} ${icon('lock')}</button><p class="muted small-text center">${icon('shield')} Secure checkout · Free cancellation up to 48 hours before check-in</p></form></div>
        ${S.summaryCard(q, d)}</div></section>`;
  };

  const luhn = (n) => { let s = 0, alt = false; for (let i = n.length - 1; i >= 0; i--) { let x = +n[i]; if (alt) { x *= 2; if (x > 9) x -= 9; } s += x; alt = !alt; } return s % 10 === 0; };
  S.validatePayment = (form) => {
    const f = new FormData(form); const e = {}; const method = draft().method === 'card' ? 'card' : 'upi';
    if (method === 'upi') { if (!/^[\w.\-]{2,}@[a-z]{2,}$/i.test((f.get('upi') || '').trim())) e.upi = 'Enter a valid UPI ID, e.g. name@bank.'; }
    else {
      const no = (f.get('cardno') || '').replace(/\s/g, ''); if (!/^\d{13,19}$/.test(no) || !luhn(no)) e.cardno = 'Enter a valid card number.';
      const m = /^(\d{2})\/(\d{2})$/.exec((f.get('exp') || '').trim()); const now = new Date(); if (!m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1], 0, 23, 59) < now) e.exp = 'Enter a valid, future expiry date.';
      if (!/^\d{3,4}$/.test((f.get('cvv') || '').trim())) e.cvv = 'Enter the 3 or 4 digit CVV.';
    }
    return { e, method, card: (f.get('cardno') || '').replace(/\s/g, '') };
  };

  /* ---------- 4. confirmation ---------- */
  /* Decorative pass graphic: three finder squares + seeded noise. Deliberately NOT a real QR code. */
  const qr = (seed) => {
    const r = S.rng(S.hash(seed)); const n = 21; let cells = '';
    const finder = (ox, oy) => { let o = ''; for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const edge = x === 0 || y === 0 || x === 6 || y === 6; const core = x > 1 && x < 5 && y > 1 && y < 5; if (edge || core) o += `<rect x="${ox + x}" y="${oy + y}" width="1" height="1"/>`; } return o; };
    const inFinder = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inFinder(x, y) && r() > 0.52) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    return `<svg viewBox="-1 -1 23 23" class="qr" aria-label="Demo check-in pass (not a real QR code)" role="img" shape-rendering="crispEdges">${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}${cells}</svg>`;
  };
  V.confirmation = (ref) => {
    const b = S.getBooking(ref); if (!b) return V.notFound(); const prop = S.getProperty(b.propertyId); const room = S.getRoom(prop, b.roomId); const nights = S.diffDays(b.checkIn, b.checkOut);
    return `<section class="wrap sec">${S.stepper(4)}<div class="confirm card"><div class="confirm-head"><span class="tick">${icon('check')}</span><div><h1>Booking confirmed${b.guest.name ? ', ' + esc(b.guest.name.split(' ')[0]) : ''}!</h1><p class="muted">A confirmation has been sent to ${esc(b.guest.email)} <span class="small-text">(simulated)</span></p></div></div>
      <div class="confirm-grid"><div><div class="ref">Booking reference<strong>${b.ref}</strong></div>
        <dl class="kv big"><div><dt>Property</dt><dd>${esc(prop.name)}<br><span class="muted">${esc(prop.area)}, ${esc(prop.city)}</span></dd></div><div><dt>Dates</dt><dd>${S.fmtDate(b.checkIn, true)} → ${S.fmtDate(b.checkOut, true)}<br><span class="muted">${S.plural(nights, 'night')} · check-in ${prop.checkIn}</span></dd></div>
        <div><dt>${esc(room.name)}</dt><dd>${b.units.map((u) => S.unitLabel(room, u)).join(', ')}</dd></div>
        <div><dt>Paid</dt><dd>${inr(b.paid)} ${b.paid < b.total ? `<span class="muted">· ${inr(b.total - b.paid)} due at check-in</span>` : `<span class="ok">· paid in full</span>`}</dd></div>${b.partner ? `<div><dt>Partner referral</dt><dd>${esc(b.partner)} <span class="muted">(tracked)</span></dd></div>` : ''}</dl></div>
        <div class="pass">${qr(b.ref)}<span>Show this pass at check-in</span><small class="muted">Demo graphic, not a scannable code</small></div></div>
      <div class="actions"><a class="btn" href="#/booking/${b.ref}">${icon('list')} Manage booking</a><button class="btn ghost" data-ics="${b.ref}">${icon('calendar')} Add to calendar</button><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`I'm staying at ${prop.name}, ${prop.city} from ${S.fmtDate(b.checkIn)} to ${S.fmtDate(b.checkOut)}! Booking ${b.ref}`)}">${icon('share')} Share on WhatsApp</a><a class="btn ghost" href="#/booking/${b.ref}?tab=messages">${icon('chat')} Message the property</a></div>
      <div class="next"><h3>What happens next</h3><ol><li>${icon('chat')}<span><strong>Say hello.</strong> Message the property to ask about early check-in or directions.</span></li><li>${icon('key')}<span><strong>Check in</strong> from ${prop.checkIn} with your photo ID.</span></li><li>${icon('refresh')}<span><strong>Love it?</strong> Extend your stay anytime from My bookings.</span></li><li>${icon('star')}<span><strong>After your stay</strong>, tell us how it went.</span></li></ol></div></div></section>`;
  };
})(window.SOC);
