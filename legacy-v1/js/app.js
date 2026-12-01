/* Router + event wiring (single delegated listeners; views are pure string renderers). */
window.SOC = window.SOC || {};
(function (S) {
  const { $, $$, esc, icon, inr } = S;
  const app = () => $('#app');
  const parseHash = () => { const raw = location.hash.replace(/^#/, '') || '/'; const [path, qs] = raw.split('?'); return { parts: path.split('/').filter(Boolean), q: Object.fromEntries(new URLSearchParams(qs || '')), path }; };
  const go = (h) => { if (location.hash === h) render(); else location.hash = h; };
  S.go = go;

  function route() {
    const { parts, q } = parseHash(); const V = S.views; const [a, b] = parts;
    switch (a) {
      case undefined: return V.home();
      case 'search': return V.search(q);
      case 'property': return V.property(b);
      case 'select': return V.select();
      case 'details': return V.details();
      case 'payment': return V.payment();
      case 'confirmation': return V.confirmation(b);
      case 'dashboard': return V.dashboard(q);
      case 'booking': return V.booking(b, q);
      case 'host': return V.host(q);
      default: return V.notFound();
    }
  }
  function render(keepScroll) {
    const y = window.scrollY; let html;
    try { html = route(); } catch (e) { console.error(e); html = `<section class="wrap sec"><div class="empty card"><h2>Something went wrong</h2><p>${esc(e.message)}</p><a class="btn" href="#/">Back to home</a></div></section>`; }
    app().innerHTML = S.header() + `<main id="main" tabindex="-1">${html}</main>` + S.footer();
    const { parts, q } = parseHash(); window.scrollTo(0, keepScroll ? y : 0); afterRender(parts, q);
    document.title = 'Sociotels · Stay. Connect. Experience.';
  }
  S.render = render;

  function afterRender(parts, q) {
    tickHold();
    if (parts[0] === 'booking') {
      const log = $('[data-chat-log]'); if (log) log.scrollTop = log.scrollHeight;
      const ext = $('[data-ext-result]'); if (ext) ext.innerHTML = S.renderExtension(ext.dataset.ref, 2);
    }
    if (parts[0] === 'search' && q.stay === 'extended') { const f = $('.stay-toggle'); if (f) f.remove(); }
  }

  /* ---------- seat-hold countdown ---------- */
  function tickHold() {
    const left = S.holdLeft(); const el = $('[data-hold-time]'); const { parts } = parseHash();
    if (el) { const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000); el.textContent = `${m}:${String(s).padStart(2, '0')}`; $('[data-hold]').classList.toggle('low', left < 120000); }
    if (S.state.draft.holdUntil && left === 0 && ['details', 'payment', 'select'].includes(parts[0])) {
      S.state.draft.holdUntil = null; S.save();
      S.modal(`<h3>Your hold has expired</h3><p>We released your ${S.state.draft.units.length > 1 ? 'beds' : 'bed'} so other guests can book. Availability may have changed - let's check again.</p><button class="btn" data-close data-goto="#/select">Choose again</button>`);
    }
  }
  setInterval(tickHold, 1000);

  const draft = () => S.state.draft;
  const refreshSummary = () => { const el = $('aside.summary'); if (el) el.outerHTML = S.summaryCard(S.currentQuote(), draft()); };
  const clearErr = () => $$('[data-err]').forEach((e) => { e.hidden = true; });
  const showErr = (errs) => { clearErr(); let first = null; Object.entries(errs).forEach(([k, msg]) => { const el = $(`[data-err="${k}"]`); if (el) { el.textContent = msg; el.hidden = false; if (!first) first = el; } }); if (first) { const inp = first.closest('label, form') && first.parentElement.querySelector('input,select,textarea'); if (inp) inp.focus(); } };

  /* ---------- clicks ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target; const c = (sel) => t.closest(sel);
    let el;
    if (c('[data-reset]')) { e.preventDefault(); if (confirm('Reset all demo data (bookings, reviews, chats)?')) S.resetDemo(); return; }
    if ((el = c('[data-goto]'))) { go(el.dataset.goto); }
    if ((el = c('[data-stay]'))) { const s = S.state.search; s.stay = el.dataset.stay; s.checkOut = S.addDays(s.checkIn, el.dataset.stay === 'extended' ? 30 : 3); S.save(); $$('[data-stay]').forEach((b) => b.classList.toggle('on', b === el)); const co = $('input[name=checkOut]'); if (co) co.value = s.checkOut; return; }
    if ((el = c('[data-select-room]'))) { const s = S.state.search; S.state.draft = { propertyId: parseHash().parts[1], roomId: el.dataset.selectRoom, units: [], guests: s.guests, extras: {}, voucher: '', guest: draft().guest || {}, holdUntil: null, payMode: 'full' }; S.save(); go('#/select'); return; }
    if ((el = c('[data-switch-room]'))) { draft().roomId = el.dataset.switchRoom; draft().units = []; S.save(); render(true); return; }
    if ((el = c('[data-bed]'))) {
      const d = draft(); const u = el.dataset.bed; const need = S.state.search.guests;
      if (d.units.includes(u)) d.units = d.units.filter((x) => x !== u); else if (need === 1) d.units = [u]; else if (d.units.length < need) d.units.push(u); else { S.toast(`You've already picked ${S.plural(need, 'bed')}. Tap one to deselect.`); return; }
      S.save(); render(true); return;
    }
    if ((el = c('[data-qty]'))) { const d = draft(); const prop = S.getProperty(d.propertyId); const room = S.getRoom(prop, d.roomId); const s = S.state.search; const free = S.freeUnits(prop, room, s.checkIn, s.checkOut); const n = Math.max(1, Math.min(free.length, d.units.length + Number(el.dataset.qty))); d.units = free.slice(0, n); S.save(); render(true); return; }
    if (c('[data-continue-select]')) { S.startHold(); go('#/details'); return; }
    if (c('[data-apply-voucher]')) { const v = $('[data-voucher-input]').value.trim().toUpperCase(); const msg = $('[data-voucher-msg]'); const def = S.VOUCHERS[v];
      if (!v) { draft().voucher = ''; msg.textContent = ''; } else if (def) { draft().voucher = v; msg.className = 'v-msg ok small-text'; msg.innerHTML = `${S.icons.check} ${esc(def.label)} applied`; } else { draft().voucher = ''; msg.className = 'v-msg err-text small-text'; msg.textContent = 'That code is not valid or has expired. Try WELCOME10.'; }
      S.save(); refreshSummary(); return; }
    if ((el = c('[data-paytab]'))) { draft().method = el.dataset.paytab; S.save(); $$('[data-paytab]').forEach((b) => b.classList.toggle('on', b === el)); $$('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== el.dataset.paytab; }); clearErr(); return; }
    if ((el = c('[data-compare-open]'))) { S.compareModal(); return; }
    if (c('[data-compare-clear]')) { S.state.compare = []; S.save(); render(true); return; }
    if (c('[data-filter-reset]')) { S.filters = { type: 'any', women: false, max: 4000, sort: 'recommended', amen: [] }; render(true); return; }
    if ((el = c('[data-wa-prop]'))) { const p = S.getProperty(el.dataset.waProp); window.open(`https://wa.me/${S.WHATSAPP}?text=${encodeURIComponent('Hi Sociotels, I have a question about ' + p.name)}`, '_blank', 'noopener'); return; }
    if ((el = c('[data-ics]'))) { e.preventDefault(); const b = S.getBooking(el.dataset.ics); S.download(`sociotels-${b.ref}.ics`, S.icsFor(b), 'text/calendar'); S.toast('Calendar file downloaded'); return; }
    if ((el = c('[data-invoice]'))) { e.preventDefault(); const b = S.getBooking(el.dataset.invoice); const p = S.getProperty(b.propertyId); S.download(`receipt-${b.ref}.txt`, `SOCIOTELS RECEIPT (DEMO)\nBooking: ${b.ref}\nProperty: ${p.name}\nStay: ${b.checkIn} to ${b.checkOut}\nTotal: ${inr(b.total)}\nPaid: ${inr(b.paid)}\nThis is a prototype receipt and has no tax validity.\n`); return; }
    if ((el = c('[data-cancel]'))) { const ref = el.dataset.cancel; S.modal(`<h3>Cancel this booking?</h3><p>Booking <strong>${ref}</strong> will be cancelled and your ${S.getBooking(ref).units.length > 1 ? 'beds' : 'bed'} released. You are within the free-cancellation window, so a full refund would be issued (simulated).</p><div class="row gap"><button class="btn ghost" data-close>Keep booking</button><button class="btn danger" data-cancel-yes="${ref}">Yes, cancel</button></div>`); return; }
    if ((el = c('[data-cancel-yes]'))) { S.cancelBooking(el.dataset.cancelYes); S.closeModal(); S.toast('Booking cancelled. Refund initiated (simulated).'); go('#/dashboard?tab=cancelled'); return; }
    if ((el = c('[data-quick]'))) { sendChat(el.dataset.ref, el.dataset.quick); return; }
    if ((el = c('[data-ext]'))) { $$('[data-ext]').forEach((b) => b.classList.toggle('on', b === el)); const r = $('[data-ext-result]'); r.dataset.n = el.dataset.ext; r.innerHTML = S.renderExtension(r.dataset.ref, Number(el.dataset.ext)); return; }
    if ((el = c('[data-ext-confirm]'))) { const add = S.applyExtension(el.dataset.ref, Number(el.dataset.extConfirm)); S.toast(`Stay extended. ${inr(add)} charged (simulated).`, 'ok'); go(`#/booking/${el.dataset.ref}`); render(); return; }
    if ((el = c('[data-ext-switch]'))) { const add = S.applyExtension(el.dataset.ref, Number(el.dataset.n), el.dataset.extSwitch); S.toast(`Stay extended with a bed switch. ${inr(add)} charged (simulated).`, 'ok'); go(`#/booking/${el.dataset.ref}`); render(); return; }
    if ((el = c('[data-star]'))) { const v = Number(el.dataset.star); const form = c('form'); form.dataset.overall = v; $$('[data-star]', form).forEach((b) => { const on = Number(b.dataset.star) <= v; b.classList.toggle('on', on); b.setAttribute('aria-checked', Number(b.dataset.star) === v); }); return; }
    if ((el = c('[data-tag]'))) { el.classList.toggle('on'); return; }
    if (c('[data-sync]')) { const m = $('[data-sync-msg]'); m.textContent = 'Syncing with channels…'; setTimeout(() => { m.textContent = 'Synced just now. 0 conflicts found. (Simulated - production uses the AxisRooms / channel-manager API.)'; S.toast('Channels in sync', 'ok'); }, 900); return; }
  });

  /* ---------- form submits ---------- */
  document.addEventListener('submit', (e) => {
    const f = e.target; e.preventDefault(); let el;
    if (f.matches('[data-search-form]')) { if (!S.readSearchForm(f)) return; const { parts } = parseHash(); if (!parts.length || parts[0] === 'search') { const s = S.state.search; const qs = []; if (s.dest) qs.push('dest=' + encodeURIComponent(s.dest)); if (s.stay === 'extended') qs.push('stay=extended'); go('#/search' + (qs.length ? '?' + qs.join('&') : '')); } else render(true); return; }
    if (f.matches('[data-details-form]')) { const errs = S.validateDetails(); if (Object.keys(errs).length) { showErr(errs); return; } S.save(); go('#/payment'); return; }
    if (f.matches('[data-pay-form]')) { const v = S.validatePayment(f); if (Object.keys(v.e).length) { showErr(v.e); return; } clearErr(); payNow(v); return; }
    if (f.matches('[data-chat-form]')) { const i = f.elements.msg; const txt = i.value.trim(); if (!txt) return; i.value = ''; sendChat(f.dataset.chatForm, txt); return; }
    if ((el = f.matches('[data-feedback-form]') && f)) {
      const overall = Number(f.dataset.overall || 0); if (!overall) { showErr({ fb: 'Please tap a star rating first.' }); return; }
      const fd = new FormData(f); const cats = Object.fromEntries(['cleanliness', 'community', 'location', 'value'].map((k) => [k, Number(fd.get(k))]));
      S.addReview(f.dataset.feedbackForm, { overall, stars: overall, cats, tags: $$('[data-tag].on', f).map((b) => b.dataset.tag), text: (fd.get('text') || '').trim() || 'Great stay!', tag: 'Verified stay' }); S.toast('Thanks! Your review is live.', 'ok'); render(); return;
    }
  });

  /* ---------- inputs / changes ---------- */
  document.addEventListener('input', (e) => {
    const t = e.target; if (t.matches('[data-guest]')) { draft().guest[t.name] = t.value; S.save(); const er = $(`[data-err="${t.name}"]`); if (er) er.hidden = true; }
    if (t.matches('[data-filter="max"]')) { S.filters.max = Number(t.value); const lbl = t.closest('label').querySelector('strong'); lbl.textContent = inr(S.filters.max); clearTimeout(S._ft); S._ft = setTimeout(() => render(true), 250); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target; let el;
    if (t.matches('[data-guest]')) { draft().guest[t.name] = t.value; S.save(); }
    if (t.matches('[data-guest-check]')) { draft().guest.terms = t.checked; S.save(); }
    if (t.matches('[data-extra]')) { draft().extras[t.dataset.extra] = t.checked; t.closest('.extra').classList.toggle('on', t.checked); S.save(); refreshSummary(); }
    if (t.matches('[name=payMode]')) { draft().payMode = t.value; S.save(); $$('.paymode label').forEach((l) => l.classList.toggle('on', l.contains(t))); const q = S.currentQuote(); $('[data-pay-btn]').innerHTML = `Pay ${inr(t.value === 'deposit' ? q.deposit : q.total)} ${S.icons.lock || ''}`; }
    if (t.matches('[data-filter]') && t.dataset.filter !== 'max') { S.filters[t.dataset.filter] = t.type === 'checkbox' ? t.checked : t.value; render(true); }
    if (t.matches('[data-filter-amen]')) { const a = S.filters.amen; const k = t.dataset.filterAmen; S.filters.amen = t.checked ? a.concat(k) : a.filter((x) => x !== k); render(true); }
    if (t.matches('[data-compare]')) { const id = t.dataset.compare; const arr = S.state.compare; if (t.checked) { if (arr.length >= 3) { t.checked = false; S.toast('You can compare up to 3 properties.'); return; } arr.push(id); } else S.state.compare = arr.filter((x) => x !== id); S.save(); render(true); }
    if (t.matches('[data-host-prop]')) go('#/host?p=' + t.value);
    if (t.matches('[name=checkIn]')) { const co = t.form.elements.checkOut; if (co && co.value <= t.value) co.value = S.addDays(t.value, 1); if (co) co.min = S.addDays(t.value, 1); }
  });
  document.addEventListener('input', (e) => { const t = e.target; if (t.name === 'cardno') { t.value = t.value.replace(/[^\d]/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(); } if (t.name === 'exp') { let v = t.value.replace(/[^\d]/g, '').slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); t.value = v; } });

  /* ---------- helpers ---------- */
  function sendChat(ref, text) {
    S.sendMessage(ref, text); const log = $('[data-chat-log]'); if (!log) { go(`#/booking/${ref}?tab=messages`); return; }
    if (log.querySelector('p.muted')) log.innerHTML = '';
    log.insertAdjacentHTML('beforeend', S.msgHtml({ from: 'guest', text, at: Date.now() }));
    log.insertAdjacentHTML('beforeend', '<div class="msg property typing" data-typing><div class="bubble"><i></i><i></i><i></i></div></div>'); log.scrollTop = log.scrollHeight;
    setTimeout(() => { S.replyMessage(ref, text); const t = $('[data-typing]'); if (t) t.remove(); const l = $('[data-chat-log]'); if (l) { const m = S.state.threads[ref]; l.insertAdjacentHTML('beforeend', S.msgHtml(m[m.length - 1])); l.scrollTop = l.scrollHeight; } }, 1100);
  }

  function payNow(v) {
    const btn = $('[data-pay-btn]'); const err = $('[data-pay-err]'); err.hidden = true; const q = S.currentQuote(); const d = draft(); const due = d.payMode === 'deposit' ? q.deposit : q.total;
    btn.disabled = true; btn.innerHTML = `<span class="spin"></span> Processing…`;
    setTimeout(() => {
      if (v.method === 'card' && v.card.endsWith('0002')) { btn.disabled = false; btn.innerHTML = `Pay ${inr(due)} ${S.icons.lock}`; err.hidden = false; err.innerHTML = `${S.icons.alert} <span><strong>Payment declined.</strong> Your bank declined this card. No money was taken and your ${d.units.length > 1 ? 'beds are' : 'bed is'} still held. Try another card or switch to UPI.</span>`; return; }
      const r = S.confirmBooking(due, v.method);
      if (!r.ok) { S.modal(`<h3>Sorry - that ${d.units.length > 1 ? 'bed was' : 'bed was'} just booked</h3><p>Another guest completed their booking a moment ago. You haven't been charged. Let's pick another option.</p><button class="btn" data-close data-goto="#/select">Choose again</button>`); return; }
      go('#/confirmation/' + r.booking.ref);
    }, 1600);
  }

  window.addEventListener('hashchange', () => render());
  document.addEventListener('DOMContentLoaded', () => render());
})(window.SOC);
