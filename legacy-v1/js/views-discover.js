/* Views: Home / discovery, search listing (+compare), property details. */
window.SOC = window.SOC || {};
(function (S) {
  const { esc, icon, inr } = S;
  S.views = S.views || {};

  S.views.home = () => {
    const dests = [...new Set(S.PROPERTIES.map((p) => p.city))];
    return `<section class="hero"><div class="wrap hero-in"><div class="hero-copy"><span class="eyebrow">A network of community-oriented hospitality spaces</span>
      <h1>Stay somewhere you'll actually <em>meet people</em>.</h1><p>Compare hostels and private rooms, pick your exact bed, book in minutes and extend your stay when you fall in love with the place.</p>
      <div class="stay-toggle" role="tablist"><button class="on" data-stay="short" role="tab">Short stay</button><button data-stay="extended" role="tab">Extended stay · 28+ nights</button></div>
      ${S.searchForm({ label: 'Find stays' })}
      <ul class="trust"><li>${icon('check')} Pick your exact bed</li><li>${icon('check')} Free cancellation 48h before</li><li>${icon('check')} Extend your stay in two taps</li></ul></div>
      <div class="hero-art">${S.art('facade', S.PROPERTIES[0].theme, 'hero-svg')}<div class="float-card">${icon('users')}<div><strong>Community dinner tonight</strong><span>Natura Backpackers · 7:30 PM</span></div></div></div></div></section>
    <section class="wrap sec"><div class="sec-head"><h2>Popular destinations</h2><a href="#/search">See all stays ${icon('arrow')}</a></div>
      <div class="dest-grid">${dests.map((c) => { const p = S.PROPERTIES.find((x) => x.city === c); return `<a class="dest" href="#/search?dest=${encodeURIComponent(c)}" data-dest="${esc(c)}">${S.cover(p)}<span><strong>${esc(c)}</strong>${S.plural(S.PROPERTIES.filter((x) => x.city === c).length, 'property', 'properties')}</span></a>`; }).join('')}</div></section>
    <section class="wrap sec"><div class="sec-head"><h2>Featured properties</h2></div><div class="grid">${S.PROPERTIES.slice(0, 3).map((p) => S.propertyCard(p)).join('')}</div></section>
    <section class="wrap sec why"><h2>Built for how people actually travel</h2><div class="why-grid">
      ${[['bed', 'Bed-level booking', 'See the actual bunk map. Choose a lower bunk by the window or stay next to your friends.'], ['users', 'Community built in', 'Weekly walks, dinners and meet-ups listed on every property page.'], ['monitor', 'Workation ready', 'Weekly and monthly pricing, desks and fast Wi-Fi for remote workers.'], ['chat', 'Talk to the property', 'In-booking chat and WhatsApp support, before and during your stay.']].map((x) => `<div class="why-card">${icon(x[0])}<h4>${x[1]}</h4><p>${x[2]}</p></div>`).join('')}</div></section>
    <section class="wrap sec"><div class="banner"><div><h3>Staying longer than a week?</h3><p>Weekly stays save 8%, monthly stays save 20% - demo pricing, with laundry credit and co-working passes.</p></div><a class="btn light" href="#/search?stay=extended">Explore extended stays</a></div></section>`;
  };

  /* -------- listing -------- */
  S.views.search = (q) => {
    const s = S.state.search; s.dest = q.dest || '';
    if (q.stay === 'extended' && S.diffDays(s.checkIn, s.checkOut) < 28) { s.checkOut = S.addDays(s.checkIn, 30); S.save(); }
    const F = S.filters = S.filters || { type: 'any', women: false, max: 4000, sort: 'recommended', amen: [] };
    let list = S.PROPERTIES.filter((p) => !s.dest || p.city === s.dest).map((p) => {
      const av = S.propertyAvailability(p, s.checkIn, s.checkOut).filter((a) => (F.type === 'any' || a.room.type === F.type) && (!F.women || a.room.gender === 'female') && a.room.price <= F.max);
      const ok = av.filter((a) => a.free >= 1); return { p, ok: ok.length > 0, min: ok.length ? Math.min(...ok.map((a) => a.room.price)) : 0, hasRooms: av.length > 0 };
    }).filter((x) => x.hasRooms && F.amen.every((a) => x.p.amenities.includes(a)));
    const rank = (x) => (F.sort === 'price' ? x.min || 1e9 : F.sort === 'rating' ? -Number(S.ratingFor(x.p).avg) : (x.ok ? 0 : 1000) - Number(S.ratingFor(x.p).avg));
    list.sort((a, b) => (F.sort === 'priceDesc' ? (b.min - a.min) : rank(a) - rank(b)));
    const nights = S.diffDays(s.checkIn, s.checkOut);
    return `<section class="wrap sec"><div class="list-head"><div><h1>${s.dest ? 'Stays in ' + esc(s.dest) : 'All Sociotels stays'}</h1><p class="muted" data-count>${S.plural(list.length, 'property', 'properties')} · ${S.fmtShort(s.checkIn)} → ${S.fmtShort(s.checkOut)} (${S.plural(nights, 'night')}) · ${S.plural(s.guests, 'guest')}${nights >= 28 ? ' · extended-stay pricing applies' : ''}</p></div></div>
      ${S.searchForm({ compact: true, label: 'Update' })}
      <div class="list-layout"><aside class="filters card" aria-label="Filters"><h4>${icon('filter')} Filters</h4>
        <label class="f"><span>Room type</span><select data-filter="type"><option value="any" ${F.type === 'any' ? 'selected' : ''}>Dorm beds & private rooms</option><option value="dorm" ${F.type === 'dorm' ? 'selected' : ''}>Dorm beds only</option><option value="private" ${F.type === 'private' ? 'selected' : ''}>Private rooms only</option></select></label>
        <label class="f"><span>Max price per night: <strong>${inr(F.max)}</strong></span><input type="range" min="400" max="4000" step="100" value="${F.max}" data-filter="max"></label>
        <label class="chk"><input type="checkbox" data-filter="women" ${F.women ? 'checked' : ''}> Female-only dorms</label>
        <fieldset><legend>Amenities</legend>${[['wifi', 'Fast Wi-Fi'], ['ac', 'Air-conditioned'], ['monitor', 'Co-working'], ['drop', 'Laundry'], ['coffee', 'Café / kitchen']].map(([k, l]) => `<label class="chk"><input type="checkbox" data-filter-amen="${k}" ${F.amen.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</fieldset>
        <label class="f"><span>Sort by</span><select data-filter="sort">${[['recommended', 'Recommended'], ['price', 'Price: low to high'], ['priceDesc', 'Price: high to low'], ['rating', 'Guest rating']].map(([v, l]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <button class="btn ghost small" data-filter-reset>Clear filters</button></aside>
      <div class="results">${list.length ? list.map((x) => S.propertyCard(x.p)).join('') : `<div class="empty card">${icon('search')}<h3>No stays match these filters</h3><p>Try a different date range, remove a filter or <a href="https://wa.me/${S.WHATSAPP}" target="_blank" rel="noopener">ask us on WhatsApp</a>.</p><button class="btn small" data-filter-reset>Clear filters</button></div>`}</div></div>
      ${S.state.compare.length ? `<div class="compare-bar"><span>${icon('compare')} ${S.state.compare.length} selected to compare</span><div class="row gap"><button class="btn small ghost" data-compare-clear>Clear</button><button class="btn small" data-compare-open ${S.state.compare.length < 2 ? 'disabled' : ''}>Compare ${S.state.compare.length < 2 ? '(pick 2–3)' : 'now'}</button></div></div>` : ''}</section>`;
  };

  S.compareModal = () => {
    const ps = S.state.compare.map(S.getProperty); const s = S.state.search;
    const row = (l, f) => `<tr><th>${l}</th>${ps.map((p) => `<td>${f(p)}</td>`).join('')}</tr>`;
    S.modal(`<h3>Compare properties</h3><div class="tbl-wrap"><table class="cmp-table"><thead><tr><th></th>${ps.map((p) => `<th><a href="#/property/${p.id}" data-close>${esc(p.name)}</a></th>`).join('')}</tr></thead><tbody>
      ${row('Location', (p) => esc(p.area + ', ' + p.city))}${row('Guest rating', (p) => `${S.ratingFor(p).avg} ★ (${S.ratingFor(p).n})`)}
      ${row('Cheapest bed / room', (p) => inr(Math.min(...p.rooms.map((r) => r.price))) + ' / night')}
      ${row('Available for your dates', (p) => { const a = S.propertyAvailability(p, s.checkIn, s.checkOut); const n = a.reduce((x, y) => x + y.free, 0); return n ? `<span class="ok">${S.plural(n, 'bed/room', 'beds/rooms')} free</span>` : '<span class="soldout">Fully booked</span>'; })}
      ${row('Room types', (p) => p.rooms.map((r) => esc(r.name)).join('<br>'))}${row('Female-only dorm', (p) => (p.rooms.some((r) => r.gender === 'female') ? icon('check') : '—'))}
      ${row('Co-working', (p) => (p.amenities.includes('monitor') ? icon('check') : '—'))}${row('Air-conditioning', (p) => (p.rooms.some((r) => r.ac) ? icon('check') : '—'))}
      ${row('Check-in / out', (p) => `${p.checkIn} / ${p.checkOut}`)}${row('Community events', (p) => S.plural(p.events.length, 'weekly event'))}
      <tr><th></th>${ps.map((p) => `<td><a class="btn small" href="#/property/${p.id}" data-close>View rooms</a></td>`).join('')}</tr></tbody></table></div>`, { wide: true, label: 'Compare properties' });
  };

  /* -------- property details -------- */
  S.views.property = (id) => {
    const p = S.getProperty(id); if (!p) return S.views.notFound();
    const s = S.state.search; const nights = S.diffDays(s.checkIn, s.checkOut); const r = S.ratingFor(p); const av = S.propertyAvailability(p, s.checkIn, s.checkOut);
    return `<section class="wrap sec prop-page"><nav class="crumbs"><a href="#/search">Stays</a> / <a href="#/search?dest=${encodeURIComponent(p.city)}">${esc(p.city)}</a> / ${esc(p.name)}</nav>
      <div class="gallery">${S.gallery(p).map((g, i) => `<figure class="g${i}">${S.art(g.kind, p.theme)}<figcaption>${g.label}</figcaption></figure>`).join('')}</div>
      <div class="prop-head"><div><h1>${esc(p.name)}</h1><p class="muted">${icon('pin')} ${esc(p.area)}, ${esc(p.city)}, ${esc(p.state)} · <span class="rate">${icon('star')} ${r.avg}</span> (${r.n} reviews)</p>
        <div class="chips">${p.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join('')}${p.demo ? '<span class="chip demo">Demo listing</span>' : '<span class="chip live">Live Sociotels property</span>'}</div></div>
        <button class="btn ghost small" data-wa-prop="${p.id}">${icon('whatsapp')} Ask on WhatsApp</button></div>
      <div class="prop-layout"><div class="main">
        <div class="card pad"><h3>About this stay</h3><p>${esc(p.tagline)} ${esc(p.note)}</p><ul class="amen-list">${p.amenities.map((a, i) => `<li>${icon(a)} ${esc(p.amenityLabels[i])}</li>`).join('')}</ul></div>
        <div class="card pad" id="rooms"><div class="row between wrapx"><div><h3>Rooms & beds</h3><p class="muted" data-avail-note>Showing availability for ${S.fmtShort(s.checkIn)} → ${S.fmtShort(s.checkOut)} · ${S.plural(nights, 'night')} · ${S.plural(s.guests, 'guest')}</p></div></div>
          ${S.searchForm({ compact: true, noDest: true, label: 'Check dates' })}
          <div class="rooms">${av.map(({ room, free }) => {
      const need = room.type === 'dorm' ? Math.min(s.guests, free) : Math.ceil(s.guests / room.capacity); const ok = free >= (room.type === 'dorm' ? s.guests : need) && free > 0;
      const q = S.quote({ propertyId: p.id, roomId: room.id, units: Array(Math.max(1, need)).fill('x'), guests: s.guests, checkIn: s.checkIn, checkOut: s.checkOut, extras: {} });
      return `<div class="room ${free ? '' : 'sold'}"><div class="room-main"><h4>${icon(room.type === 'dorm' ? 'bed' : 'key')} ${esc(room.name)} ${room.gender === 'female' ? '<span class="chip pink">Female only</span>' : ''}</h4>
              <p class="muted">${room.type === 'dorm' ? `Per bed · ${room.units}-bed room` : `Sleeps ${room.capacity}`} · ${room.ac ? 'Air-conditioned' : 'Fan cooled'}</p><ul class="feat">${room.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>
            <div class="room-side"><div class="price">${inr(room.price)}<span> / ${room.type === 'dorm' ? 'bed' : 'room'} / night</span></div>
              ${S.stayDiscountPct(nights) ? `<div class="ok small-text">${S.stayDiscountPct(nights)}% long-stay discount applied at checkout</div>` : ''}
              ${free === 0 ? `<div class="soldout small-text">${icon('alert')} Sold out for your dates</div><a class="btn ghost small" href="#/search?dest=${encodeURIComponent(p.city)}">See other stays</a>`
          : `<div class="${free <= 2 ? 'urgent' : 'ok'} small-text">${free <= 2 ? `Only ${free} left` : `${free} ${room.type === 'dorm' ? 'beds' : 'rooms'} free`}${!ok ? ` · not enough for ${S.plural(s.guests, 'guest')}` : ''}</div>
              <div class="muted small-text">Total from ${inr(q ? q.total : room.price)} incl. taxes</div><button class="btn small" data-select-room="${room.id}" ${ok ? '' : 'disabled'}>${room.type === 'dorm' ? 'Choose beds' : 'Choose room'} ${icon('arrow')}</button>`}</div></div>`;
    }).join('')}</div></div>
        <div class="card pad"><h3>Community & events</h3><ul class="events">${p.events.map((e) => `<li><span class="day">${e[0]}</span>${esc(e[1])}</li>`).join('')}</ul></div>
        <div class="card pad"><h3>Guest reviews</h3><div class="reviews">${S.reviewsFor(p.id).slice(0, 6).map((v) => `<div class="review"><div class="row between"><strong>${esc(v.name)}</strong>${S.stars(v.stars || v.overall, true)}</div><p>${esc(v.text)}</p><span class="muted small-text">${esc(v.tag || 'Verified stay')} · ${esc(v.when)}</span></div>`).join('')}</div><p class="muted small-text">Reviews shown here are sample content for the prototype.</p></div>
        <div class="card pad"><h3>House rules</h3><ul class="rules"><li>Check-in from ${p.checkIn} · Check-out by ${p.checkOut}</li><li>Government photo ID required at check-in</li><li>Free cancellation up to 48 hours before check-in</li><li>Quiet hours 11 PM – 7 AM in dorms</li></ul></div></div>
      </div></section>`;
  };

  S.views.notFound = () => `<section class="wrap sec"><div class="empty card">${icon('alert')}<h2>We couldn't find that page</h2><a class="btn" href="#/">Back to home</a></div></section>`;
})(window.SOC);
