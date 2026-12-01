/* Views: guest dashboard, booking detail (overview / messages / extend / feedback), host concept view. */
window.SOC = window.SOC || {};
(function (S) {
  const { esc, icon, inr } = S;
  const V = S.views;
  const LABEL = { upcoming: 'Upcoming', 'in-stay': 'Staying now', completed: 'Completed', cancelled: 'Cancelled' };

  V.dashboard = (q) => {
    const tab = q.tab || 'active'; const all = S.state.bookings.slice().sort((a, b) => (a.checkIn < b.checkIn ? 1 : -1));
    const groups = { active: all.filter((b) => ['upcoming', 'in-stay'].includes(S.statusOf(b))), past: all.filter((b) => S.statusOf(b) === 'completed'), cancelled: all.filter((b) => S.statusOf(b) === 'cancelled') };
    const list = groups[tab] || [];
    const todo = all.filter((b) => S.statusOf(b) === 'completed' && !b.reviewed);
    return `<section class="wrap sec"><div class="list-head"><div><h1>My bookings</h1><p class="muted">Manage stays, message properties, extend or leave feedback.</p></div><a class="btn" href="#/search">${icon('plus')} Book another stay</a></div>
      ${todo.length ? `<div class="note info">${icon('star')}<span>How was ${esc(S.getProperty(todo[0].propertyId).name)}? <a href="#/booking/${todo[0].ref}?tab=feedback">Share your feedback</a> - it takes a minute and helps future guests.</span></div>` : ''}
      <div class="tabs" role="tablist">${[['active', 'Upcoming & current'], ['past', 'Past stays'], ['cancelled', 'Cancelled']].map(([k, l]) => `<a class="${tab === k ? 'on' : ''}" href="#/dashboard?tab=${k}" role="tab">${l} <span class="pill">${groups[k].length}</span></a>`).join('')}</div>
      <div class="bk-list">${list.length ? list.map(bookingCard).join('') : `<div class="empty card">${icon('calendar')}<h3>Nothing here yet</h3><p>${tab === 'active' ? 'Your next adventure starts with a search.' : 'No bookings in this list.'}</p><a class="btn" href="#/search">Find a stay</a></div>`}</div></section>`;
  };

  const bookingCard = (b) => {
    const p = S.getProperty(b.propertyId); const room = S.getRoom(p, b.roomId); const st = S.statusOf(b); const nights = S.diffDays(b.checkIn, b.checkOut); const until = S.diffDays(S.TODAY, b.checkIn);
    return `<article class="card bk"><div class="bk-art">${S.cover(p)}</div><div class="bk-body"><div class="row between"><h3>${esc(p.name)}</h3><span class="status ${st}">${LABEL[st]}</span></div>
      <p class="muted">${icon('pin')} ${esc(p.city)} · ${esc(room.name)} · ${b.units.map((u) => S.unitLabel(room, u)).join(', ')}</p>
      <p>${icon('calendar')} ${S.fmtDate(b.checkIn, true)} → ${S.fmtDate(b.checkOut, true)} · ${S.plural(nights, 'night')}${st === 'upcoming' ? ` <span class="muted">· starts in ${S.plural(until, 'day')}</span>` : ''}</p>
      <div class="row between wrapx"><span class="muted small-text">Ref ${b.ref} · ${inr(b.total)}</span><div class="row gap wrapx"><a class="btn small ghost" href="#/booking/${b.ref}?tab=messages">${icon('chat')} Message</a>${['upcoming', 'in-stay'].includes(st) ? `<a class="btn small ghost" href="#/booking/${b.ref}?tab=extend">${icon('refresh')} Extend</a>` : ''}${st === 'completed' && !b.reviewed ? `<a class="btn small" href="#/booking/${b.ref}?tab=feedback">${icon('star')} Review</a>` : ''}<a class="btn small" href="#/booking/${b.ref}">Details</a></div></div></div></article>`;
  };

  V.booking = (ref, q) => {
    const b = S.getBooking(ref); if (!b) return V.notFound(); const p = S.getProperty(b.propertyId); const room = S.getRoom(p, b.roomId); const st = S.statusOf(b);
    const tab = q.tab || 'overview'; const canExtend = ['upcoming', 'in-stay'].includes(st); const canReview = st === 'completed';
    const tabs = [['overview', 'Overview', 'info'], ['messages', 'Messages', 'chat'], ['extend', 'Extend stay', 'refresh'], ['feedback', 'Feedback', 'star']];
    let pane = '';
    if (tab === 'messages') pane = messagesPane(b, p);
    else if (tab === 'extend') pane = extendPane(b, p, room, canExtend, st);
    else if (tab === 'feedback') pane = feedbackPane(b, p, canReview, st);
    else pane = overviewPane(b, p, room, st);
    return `<section class="wrap sec"><a class="back" href="#/dashboard">${icon('left')} My bookings</a>
      <div class="card pad bk-head"><div><span class="status ${st}">${LABEL[st]}</span><h1>${esc(p.name)}</h1><p class="muted">${icon('pin')} ${esc(p.city)} · Ref <strong>${b.ref}</strong> · ${S.fmtDate(b.checkIn)} → ${S.fmtDate(b.checkOut)}</p></div><div class="row gap wrapx"><button class="btn ghost small" data-ics="${b.ref}">${icon('calendar')} Calendar</button><button class="btn ghost small" data-wa-prop="${p.id}">${icon('whatsapp')} WhatsApp</button></div></div>
      <div class="tabs" role="tablist">${tabs.map(([k, l, i]) => `<a class="${tab === k ? 'on' : ''}" href="#/booking/${ref}?tab=${k}" role="tab">${icon(i)} ${l}</a>`).join('')}</div>${pane}</section>`;
  };

  const overviewPane = (b, p, room, st) => {
    const nights = S.diffDays(b.checkIn, b.checkOut); const q = S.quote({ propertyId: b.propertyId, roomId: b.roomId, units: b.units, guests: b.guests, checkIn: b.checkIn, checkOut: b.checkOut, extras: b.extras, voucher: b.voucher });
    return `<div class="two-col"><div class="card pad"><h3>Stay details</h3><dl class="kv big"><div><dt>Room</dt><dd>${esc(room.name)}<br>${b.units.map((u) => S.unitLabel(room, u)).join(', ')}</dd></div><div><dt>Check-in</dt><dd>${S.fmtDate(b.checkIn, true)}, from ${p.checkIn}</dd></div><div><dt>Check-out</dt><dd>${S.fmtDate(b.checkOut, true)}, by ${p.checkOut}</dd></div>
      <div><dt>Guest</dt><dd>${esc(b.guest.name)}<br><span class="muted">${esc(b.guest.email)}</span></dd></div><div><dt>Payment</dt><dd>${inr(b.paid)} paid of ${inr(b.total)} ${b.paid < b.total ? `<br><span class="urgent">${inr(b.total - b.paid)} due at check-in</span>` : ''}</dd></div>${b.extended ? `<div><dt>Extended</dt><dd>${S.plural(b.extended, 'night')} added</dd></div>` : ''}</dl></div>
      <div class="card pad"><h3>Manage</h3><ul class="manage">${['upcoming', 'in-stay'].includes(st) ? `<li><a href="#/booking/${b.ref}?tab=extend">${icon('refresh')} Extend your stay</a></li>` : ''}<li><a href="#/booking/${b.ref}?tab=messages">${icon('chat')} Message the property</a></li><li><a href="#" data-ics="${b.ref}">${icon('calendar')} Add to calendar</a></li><li><a href="#" data-invoice="${b.ref}">${icon('download')} Download receipt</a></li></ul>
        ${st === 'upcoming' ? `<hr><p class="muted small-text">Free cancellation up to 48 hours before check-in.</p><button class="btn danger small" data-cancel="${b.ref}">Cancel booking</button>` : ''}</div></div>`;
  };

  const messagesPane = (b, p) => {
    const t = S.state.threads[b.ref] || [];
    return `<div class="card chat"><div class="chat-head"><div class="avatar">${esc(p.name[0])}</div><div><strong>${esc(p.name)}</strong><span class="muted small-text">Usually replies within a few minutes · simulated replies in this demo</span></div><a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/${S.WHATSAPP}?text=${encodeURIComponent('Hi, regarding booking ' + b.ref)}">${icon('whatsapp')} Open in WhatsApp</a></div>
      <div class="chat-log" data-chat-log aria-live="polite">${t.map(msgHtml).join('') || '<p class="muted center">No messages yet. Say hello!</p>'}</div>
      <div class="quick">${['Can I check in early?', 'How do I reach you?', 'I will arrive late tonight', 'Is breakfast included?'].map((x) => `<button class="chip btn-chip" data-quick="${esc(x)}" data-ref="${b.ref}">${esc(x)}</button>`).join('')}</div>
      <form class="chat-form" data-chat-form="${b.ref}"><input name="msg" placeholder="Type a message…" aria-label="Message" autocomplete="off"><button class="btn" type="submit">${icon('send')} Send</button></form></div>`;
  };
  const msgHtml = (m) => `<div class="msg ${m.from}"><div class="bubble">${esc(m.text)}</div><span>${m.from === 'system' ? 'Sociotels' : new Date(m.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span></div>`;
  S.msgHtml = msgHtml;

  const extendPane = (b, p, room, can, st) => {
    if (!can) return `<div class="card pad"><div class="note warn">${icon('alert')} ${st === 'cancelled' ? 'This booking was cancelled.' : 'This stay has already ended.'} <a href="#/property/${p.id}">Book ${esc(p.name)} again</a>.</div></div>`;
    return `<div class="two-col"><div class="card pad"><h3>Extend your stay</h3><p class="muted">Currently checking out <strong>${S.fmtDate(b.checkOut, true)}</strong>. How many extra nights?</p>
      <div class="chips" data-ext-nights>${[1, 2, 3, 5, 7].map((n) => `<button class="chip btn-chip ${n === 2 ? 'on' : ''}" data-ext="${n}">+${n} ${n === 1 ? 'night' : 'nights'}</button>`).join('')}</div>
      <div class="ext-result" data-ext-result data-ref="${b.ref}" data-n="2"></div></div>
      <div class="card pad"><h3>How it works</h3><ul class="manage"><li>${icon('check')} We check your exact ${room.type === 'dorm' ? 'bed' : 'room'} first, in real time.</li><li>${icon('check')} If it is taken, we offer the longest possible stay or another ${room.type === 'dorm' ? 'bed' : 'room'}.</li><li>${icon('check')} Extra nights are charged at today's nightly rate.</li></ul></div></div>`;
  };
  S.renderExtension = (ref, n) => {
    const b = S.getBooking(ref); const r = S.tryExtend(ref, n); const room = r.room;
    if (r.sameFree) return `<div class="note ok-note">${icon('check')}<span>Good news - your ${room.type === 'dorm' ? 'bed' : 'room'} is free until <strong>${S.fmtDate(r.newOut, true)}</strong>.</span></div><div class="ext-price"><span>${S.plural(n, 'extra night')} (incl. taxes)</span><strong>${inr(r.price)}</strong></div><button class="btn block" data-ext-confirm="${n}" data-ref="${ref}">Confirm extension & pay ${inr(r.price)}</button><p class="muted small-text">Demo: payment is simulated.</p>`;
    return `<div class="note warn">${icon('alert')}<span>Your current ${room.type === 'dorm' ? 'bed' : 'room'} is booked by another guest for part of that period.</span></div><div class="ext-opts">
      ${r.maxSame > 0 ? `<div class="opt"><div><strong>Extend by ${S.plural(r.maxSame, 'night')} instead</strong><p class="muted small-text">Keep your ${S.unitLabel(room, r.uid)} until ${S.fmtDate(S.addDays(b.checkOut, r.maxSame))}</p></div><button class="btn small" data-ext-confirm="${r.maxSame}" data-ref="${ref}">Extend · ${inr(r.priceMax)}</button></div>` : ''}
      ${r.alt.length ? `<div class="opt"><div><strong>Switch ${room.type === 'dorm' ? 'bed' : 'room'} for the extra nights</strong><p class="muted small-text">Stay the full ${S.plural(n, 'extra night')}. Move to: ${r.alt.map((u) => `<button class="chip btn-chip" data-ext-switch="${u}" data-n="${n}" data-ref="${ref}">${S.unitLabel(room, u)}</button>`).join(' ')}</p></div></div>` : ''}
      ${!r.maxSame && !r.alt.length ? `<div class="opt"><div><strong>No ${room.type === 'dorm' ? 'beds' : 'rooms'} free</strong><p class="muted small-text">Try fewer nights, or ask the property about waitlist options.</p></div><a class="btn small ghost" href="#/booking/${ref}?tab=messages">Message property</a></div>` : ''}</div>`;
  };

  const feedbackPane = (b, p, can, st) => {
    if (b.reviewed) { const v = S.state.reviews.find((x) => x.propertyId === b.propertyId && x.name === b.guest.name); return `<div class="card pad center"><span class="tick">${icon('check')}</span><h3>Thanks for your feedback!</h3><p class="muted">Your review of ${esc(p.name)} is now visible to other travellers.</p>${v ? `<div class="review">${S.stars(v.overall)}<p>${esc(v.text)}</p></div>` : ''}<a class="btn" href="#/property/${p.id}">See it on the property page</a></div>`; }
    if (!can) return `<div class="card pad"><div class="note info">${icon('clock')} Feedback opens after check-out on ${S.fmtDate(b.checkOut, true)}. We'll remind you by email and WhatsApp.</div></div>`;
    const cat = [['cleanliness', 'Cleanliness'], ['community', 'Community & vibe'], ['location', 'Location'], ['value', 'Value for money']];
    return `<form class="card pad" data-feedback-form="${b.ref}" novalidate><h3>How was your stay at ${esc(p.name)}?</h3>
      <div class="rate-input"><span>Overall</span><div class="star-pick" data-star-pick="overall" role="radiogroup" aria-label="Overall rating">${[1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" aria-checked="false" data-star="${i}" aria-label="${i} stars">${S.icons.star}</button>`).join('')}</div></div>
      <div class="cat-grid">${cat.map(([k, l]) => `<label class="f"><span>${l}</span><select name="${k}"><option value="5">Excellent</option><option value="4">Good</option><option value="3">Okay</option><option value="2">Poor</option><option value="1">Very poor</option></select></label>`).join('')}</div>
      <div class="chips" data-tag-pick>${['Friendly staff', 'Great for solo travellers', 'Good for work', 'Felt safe', 'Would return'].map((t) => `<button type="button" class="chip btn-chip" data-tag="${t}">${t}</button>`).join('')}</div>
      <label class="f"><span>Tell future guests more</span><textarea name="text" rows="3" placeholder="What stood out? What could be better?"></textarea></label><em class="err" data-err="fb" hidden></em>
      <button class="btn" type="submit">Submit feedback</button></form>`;
  };

  /* ---------- host concept view: occupancy calendar + channel sync ---------- */
  V.host = (q) => {
    const id = q.p || 'natura'; const p = S.getProperty(id) || S.PROPERTIES[0]; const days = 14; const dates = Array.from({ length: days }, (_, i) => S.addDays(S.TODAY, i));
    let occ = 0, total = 0;
    const rows = p.rooms.map((room) => S.unitIds(room).map((u) => {
      const cells = dates.map((d) => { const k = S.blockedOn(p, room, u, d); total++; if (k) occ++; return `<td class="cell ${k}" title="${S.unitLabel(room, u)} · ${S.fmtDate(d)} · ${k === 'guest' ? 'Booked on Sociotels' : k === 'other' ? 'Booked via OTA / walk-in' : 'Free'}"></td>`; }).join('');
      return `<tr><th scope="row"><span class="muted">${esc(room.name)}</span> ${S.unitLabel(room, u)}</th>${cells}</tr>`;
    }).join('')).join('');
    const arrivals = S.state.bookings.filter((b) => b.propertyId === p.id && b.status !== 'cancelled' && b.checkIn === S.TODAY).length;
    const departures = S.state.bookings.filter((b) => b.propertyId === p.id && b.status !== 'cancelled' && b.checkOut === S.TODAY).length;
    return `<section class="wrap sec"><div class="list-head"><div><span class="chip demo">Concept view</span><h1>Host dashboard</h1><p class="muted">How a property owner would see inventory from every channel in one place.</p></div>
      <label class="f inline"><span>Property</span><select data-host-prop>${S.PROPERTIES.map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label></div>
      <div class="stats"><div class="card stat"><span>14-day occupancy</span><strong>${Math.round((occ / total) * 100)}%</strong></div><div class="card stat"><span>Arrivals today</span><strong>${arrivals}</strong></div><div class="card stat"><span>Departures today</span><strong>${departures}</strong></div><div class="card stat"><span>Sellable units</span><strong>${p.rooms.reduce((a, r) => a + r.units, 0)}</strong></div></div>
      <div class="card pad sync"><div class="row between wrapx"><h3>${icon('cloud')} Channel sync <span class="muted small-text">(simulated)</span></h3><button class="btn small" data-sync>${icon('refresh')} Sync now</button></div>
        <div class="chips">${[['Sociotels website', 'live'], ['AxisRooms channel manager', 'ok'], ['Booking engine → WhatsApp enquiries', 'ok'], ['Partner referrals', 'ok']].map(([n, s]) => `<span class="chip ${s === 'live' ? 'live' : ''}">${icon('check')} ${n}</span>`).join('')}</div><p class="muted small-text" data-sync-msg>Last synced just now. In production a booking on any channel blocks that bed everywhere within seconds, preventing double bookings.</p></div>
      <div class="card pad"><h3>Next 14 days</h3><div class="legend"><span><i class="cell free"></i>Free</span><span><i class="cell guest"></i>Booked on Sociotels</span><span><i class="cell other"></i>Booked elsewhere</span></div>
        <div class="tbl-wrap"><table class="grid-cal"><thead><tr><th></th>${dates.map((d) => `<th class="d">${S.parse(d).getDate()}<small>${S.parse(d).toLocaleDateString('en-IN', { weekday: 'short' })}</small></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div></section>`;
  };
})(window.SOC);
