/* Shared UI pieces. */
window.SOC = window.SOC || {};
(function (S) {
  const { esc, icon, inr } = S;
  S.stars = (n, small) => `<span class="stars ${small ? 'sm' : ''}" aria-label="${n} out of 5">${[1, 2, 3, 4, 5].map((i) => `<span class="${i <= Math.round(n) ? 'on' : ''}">${S.icons.star}</span>`).join('')}</span>`;

  S.header = () => {
    const n = S.state.bookings.filter((b) => S.statusOf(b) !== 'cancelled' && S.statusOf(b) !== 'completed').length;
    return `<header class="site-header"><div class="wrap bar">
      <a class="logo" href="#/" aria-label="Sociotels home"><span class="logo-arc"></span><span class="logo-word">Sociotels</span></a>
      <nav aria-label="Main"><a href="#/search">Stays</a><a href="#/search?stay=extended">Extended stays</a><a href="#/host">For hosts</a>
        <a class="btn small ghost" href="#/dashboard">${icon('user')} My bookings${n ? `<span class="pill">${n}</span>` : ''}</a></nav>
    </div></header>`;
  };
  S.footer = () => `<footer class="site-footer"><div class="wrap"><div><strong>Sociotels</strong> · Stay. Connect. Experience.<br><span class="muted">A network of community-oriented hospitality spaces.</span></div>
    <div class="muted small-text">Prototype built for the Sociotels fellowship assessment. <strong>All property details, prices, reviews and payments are demo data / simulated.</strong>
    <br><a href="#" data-reset>Reset demo data</a> · <a href="https://wa.me/${S.WHATSAPP}" target="_blank" rel="noopener">WhatsApp support</a></div></div></footer>`;

  S.propertyCard = (p, o) => {
    o = o || {}; const s = S.state.search; const avail = S.propertyAvailability(p, s.checkIn, s.checkOut);
    const open = avail.filter((a) => a.free >= (a.room.type === 'dorm' ? 1 : 1)); const enough = avail.filter((a) => a.free * a.room.capacity >= 1);
    const cheapest = open.length ? Math.min(...open.map((a) => a.room.price)) : Math.min(...p.rooms.map((r) => r.price));
    const left = open.reduce((m, a) => (a.room.type === 'dorm' ? Math.min(m, a.free) : m), 99);
    const r = S.ratingFor(p); const sel = S.state.compare.includes(p.id); const nights = S.diffDays(s.checkIn, s.checkOut);
    return `<article class="card prop-card">
      <a href="#/property/${p.id}" class="cover">${S.cover(p)}${p.flagship ? '<span class="badge flag">Flagship property</span>' : ''}${p.demo ? '<span class="badge demo">Demo listing</span>' : ''}</a>
      <div class="body"><div class="row between"><h3><a href="#/property/${p.id}">${esc(p.name)}</a></h3><span class="rate">${icon('star')} ${r.avg} <span class="muted">(${r.n})</span></span></div>
        <p class="muted loc">${icon('pin')} ${esc(p.area)}, ${esc(p.city)}</p><p class="tagline">${esc(p.tagline)}</p>
        <div class="chips">${p.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>
        <div class="amen">${p.amenities.slice(0, 6).map((a, i) => `<span title="${esc(p.amenityLabels[i])}">${icon(a)}</span>`).join('')}</div>
        <div class="row between end foot"><div>${open.length ? `<div class="from">from <strong>${inr(cheapest)}</strong> <span class="muted">/ night</span></div>${left <= 3 ? `<div class="urgent">Only ${left} ${left === 1 ? 'bed' : 'beds'} left for your dates</div>` : `<div class="ok">${icon('check')} Available for ${S.plural(nights, 'night')}</div>`}` : `<div class="soldout">${icon('alert')} Fully booked for these dates</div>`}</div>
          <div class="row gap"><label class="cmp"><input type="checkbox" data-compare="${p.id}" ${sel ? 'checked' : ''}> Compare</label><a class="btn small ${open.length ? '' : 'ghost'}" href="#/property/${p.id}">${open.length ? 'View rooms' : 'Try other dates'}</a></div></div>
      </div></article>`;
  };

  /* shared date/guest form used on home, search and property pages */
  S.searchForm = (o) => {
    o = o || {}; const s = S.state.search;
    return `<form class="searchbox ${o.compact ? 'compact' : ''}" data-search-form novalidate>
      ${o.noDest ? '' : `<label class="f"><span>Where</span><select name="dest"><option value="">Anywhere in India</option>${[...new Set(S.PROPERTIES.map((p) => p.city))].map((c) => `<option ${s.dest === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>`}
      <label class="f"><span>Check-in</span><input type="date" name="checkIn" min="${S.TODAY}" value="${s.checkIn}"></label>
      <label class="f"><span>Check-out</span><input type="date" name="checkOut" min="${S.addDays(S.TODAY, 1)}" value="${s.checkOut}"></label>
      <label class="f"><span>Guests</span><select name="guests">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${s.guests == n ? 'selected' : ''}>${S.plural(n, 'guest')}</option>`).join('')}</select></label>
      <button class="btn" type="submit">${icon('search')} ${o.label || 'Search'}</button><p class="form-err" role="alert" hidden></p></form>`;
  };

  /* reads + validates the search form, writes to state; returns false (and shows an error) if invalid */
  S.readSearchForm = (form) => {
    const f = new FormData(form); const ci = f.get('checkIn'), co = f.get('checkOut'); const err = form.querySelector('.form-err'); let msg = '';
    if (!ci || !co) msg = 'Please choose both dates.'; else if (ci < S.TODAY) msg = 'Check-in cannot be in the past.'; else if (co <= ci) msg = 'Check-out must be after check-in.'; else if (S.diffDays(ci, co) > 90) msg = 'Stays are limited to 90 nights online - message us for longer.';
    if (msg) { err.textContent = msg; err.hidden = false; return false; }
    err.hidden = true; const s = S.state.search; s.checkIn = ci; s.checkOut = co; s.guests = Number(f.get('guests')) || 1; if (f.has('dest')) s.dest = f.get('dest'); S.save(); return true;
  };

  S.stepper = (step) => {
    const steps = ['Rooms & beds', 'Your details', 'Payment', 'Confirmed'];
    return `<ol class="stepper" aria-label="Booking progress">${steps.map((t, i) => `<li class="${i < step ? 'done' : i === step ? 'now' : ''}"><span>${i < step ? S.icons.check : i + 1}</span>${t}</li>`).join('')}</ol>`;
  };
  S.holdBar = () => `<div class="holdbar" data-hold>${icon('clock')} We are holding your ${S.state.draft.units.length > 1 ? 'beds' : 'bed'} for <strong data-hold-time>--:--</strong></div>`;

  S.summaryCard = (q, d, o) => {
    o = o || {}; const s = S.state.search; const prop = S.getProperty(d.propertyId); const room = S.getRoom(prop, d.roomId);
    return `<aside class="card summary"><div class="sum-cover">${S.cover(prop)}</div><div class="sum-body"><h4>${esc(prop.name)}</h4><p class="muted">${icon('pin')} ${esc(prop.city)}</p>
      <dl class="kv"><div><dt>Check-in</dt><dd>${S.fmtShort(s.checkIn)}, ${prop.checkIn}</dd></div><div><dt>Check-out</dt><dd>${S.fmtShort(s.checkOut)}, ${prop.checkOut}</dd></div>
      <div><dt>${esc(room.name)}</dt><dd>${d.units.length ? d.units.map((u) => S.unitLabel(room, u)).join(', ') : '<span class="muted">Nothing selected</span>'}</dd></div></dl>
      ${q ? `<table class="lines">${q.lines.map((l) => `<tr><td>${esc(l.label)}</td><td class="${l.amount < 0 ? 'neg' : ''}">${l.amount < 0 ? '−' : ''}${inr(Math.abs(l.amount))}</td></tr>`).join('')}<tr><td>Taxes (demo ${Math.round(S.TAX_RATE * 100)}%)</td><td>${inr(q.tax)}</td></tr><tr class="tot"><td>Total</td><td>${inr(q.total)}</td></tr></table>` : '<p class="muted">Select a bed or room to see the price.</p>'}
      ${o.extra || ''}</div></aside>`;
  };
})(window.SOC);
