/**
 * TRIP (manage one booking): Overview · Messages · Extend · Feedback.
 * The post-booking half of the journey: talk to the property, extend, leave feedback.
 */
import { html, $, $$ } from '../core/html.js';
import { inr, plural, firstName } from '../core/format.js';
import { fmtDayW, fmtLong, fmtRange, nightsBetween } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { photo } from '../ui/photo.js';
import { statusTag, backLink, empty, initials } from '../ui/components.js';
import { downloadIcs, downloadReceipt } from '../ui/files.js';
import { toast, confirmDialog } from '../ui/overlay.js';
import { reveal } from '../ui/motion.js';
import { state, TODAY } from '../store.js';
import { getProperty, getRoom, WHATSAPP } from '../data/catalog.js';
import { getBooking, inventory, sendMessage, markThreadSeen, extendStay, cancelBooking, submitReview, setChecklist, toggleEventRsvp, submitIdCheckin } from '../api.js';
import { statusOf, extensionOptions, currentAllocations } from '../domain/bookings.js';
import { unitInfo, unitWord } from '../domain/units.js';
import { whosAround, eventsDuring } from '../domain/community.js';
import { QUICK_QUESTIONS } from '../domain/assistant.js';
import { MEAL_PLANS, RATE_PLANS } from '../domain/pricing.js';

export const title = ({ params }) => `Booking ${params.ref}`;
const TABS = [['overview', 'Overview'], ['messages', 'Messages'], ['extend', 'Extend'], ['feedback', 'Feedback']];

export function render({ params, query }) {
  const b = getBooking(params.ref);
  if (!b) return html`<section class="container page">${empty('alert', 'Booking not found', 'It may have been removed when the demo was reset.', html`<a class="btn" href="#/trips">Your trips</a>`)}</section>`;
  const p = getProperty(b.propertyId);
  const st = statusOf(b, TODAY);
  const tab = TABS.some((t) => t[0] === query.tab) ? query.tab : 'overview';
  const unread = (state.threads[b.ref] || []).filter((m) => m.from === 'host' && !m.seen).length;
  const pane = { overview, messages, extend, feedback }[tab](b, p, st, Number(query.n) || 2);

  return html`<section class="container page">
    ${backLink('#/trips', 'Trips')}
    <header class="trip-head">${photo(p.hero, { ratio: '4x3', sizes: '120px' })}
      <div><div class="row">${statusTag(st)}<span class="xsmall muted mono">${b.ref}</span></div>
        <h1 class="h-page">${p.name}</h1><p class="small muted">${fmtDayW(b.checkIn)} → ${fmtDayW(b.checkOut)} · ${plural(nightsBetween(b.checkIn, b.checkOut), 'night')}</p></div></header>
    <div class="tabs" role="tablist" aria-label="Booking">${TABS.map(([k, l]) => html`<a role="tab" aria-selected="${tab === k}" href="#/trips/${b.ref}?tab=${k}">${l}${k === 'messages' && unread ? html`<span class="dot">${unread}</span>` : ''}</a>`)}</div>
    <div data-pane>${pane}</div>
  </section>`;
}

/* ---------------- overview ---------------- */
function overview(b, p, st) {
  const cl = b.checklist || {};
  const active = st === 'upcoming' || st === 'in-stay';
  const from = st === 'in-stay' ? TODAY : b.checkIn;
  const around = whosAround(p, from, b.checkOut);
  const events = eventsDuring(p, from, b.checkOut, 4);
  const hoursToIn = nightsBetween(TODAY, b.checkIn) * 24;
  const saver = b.rate === 'saver';
  return html`<div class="split">
    <div class="stack-5">
      <section class="card card--pad stack-4"><h2 class="section-title" style="margin:0">Your stay</h2>
        <dl class="kv">
          <div><dt>Check-in</dt><dd>${fmtLong(b.checkIn)}, from ${p.checkIn}</dd></div>
          <div><dt>Check-out</dt><dd>${fmtLong(b.checkOut)}, by ${p.checkOut}</dd></div>
          ${b.allocations.map((a) => { const r = getRoom(p, a.roomId); return html`<div><dt>${r.name}</dt><dd>${unitInfo(r, a.unit).label}${b.allocations.length > 1 ? html` <span class="muted">· ${fmtRange(a.from, a.to)}</span>` : ''}</dd></div>`; })}
          <div><dt>Meals · rate</dt><dd>${MEAL_PLANS[b.meal || 'none'].label} · ${RATE_PLANS[b.rate || 'flex'].label}</dd></div>
          <div><dt>Lead guest</dt><dd>${b.guest.name}</dd></div>
          <div><dt>Payment</dt><dd>${inr(b.paid)} of ${inr(b.total)}${b.paid < b.total ? html`<br><span style="color:var(--warn)">${inr(b.total - b.paid)} at check-in</span>` : ''}</dd></div>
          ${b.extensions ? html`<div><dt>Extended</dt><dd>${b.extensions.map((x) => plural(x.nights, 'night')).join(' + ')}</dd></div>` : ''}
        </dl></section>
      ${active ? html`<section class="card card--pad stack-3"><h2 class="section-title" style="margin:0">Before you arrive</h2>
        <ul class="checklist">
          <li class="${cl.eta ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-check="eta" ${cl.eta ? 'checked' : ''}> Tell the house when you’ll arrive</label>${!cl.eta ? html`<div class="chips" style="margin:8px 0 0 30px">${['Morning', 'Afternoon', 'Evening', 'Late night'].map((t) => html`<button class="chip" data-eta="${t}">${t}</button>`)}</div>` : ''}</li>
          <li class="${cl.id ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-check="id" ${cl.id ? 'checked' : ''}> Digital ID check-in${b.idCheckin ? html` <span class="xsmall muted">(${b.idCheckin.idType} ·•••${b.idCheckin.idLast4})</span>` : ''}</label>${!b.idCheckin ? html`<form data-id-form style="margin:8px 0 0 30px;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><select class="input" name="idType" aria-label="ID type" style="width:auto;min-width:130px"><option value="Aadhaar">Aadhaar</option><option value="Passport">Passport</option><option value="Driving Licence">Driving Licence</option></select><input class="input" name="idLast4" maxlength="4" minlength="4" pattern="[0-9A-Za-z]{4}" required placeholder="Last 4" aria-label="Last 4 characters of ID" style="width:88px"><button class="btn btn--secondary btn--sm" type="submit">Verify ID</button></form>` : ''}</li>
          <li class="${cl.route ? 'is-done' : ''}"><label class="check"><input type="checkbox" data-check="route" ${cl.route ? 'checked' : ''}> Know how to get there</label><p class="xsmall muted" style="margin-left:30px">${p.note}</p></li>
        </ul></section>` : ''}
      ${active ? html`<section class="card card--pad stack-3"><h2 class="section-title" style="margin:0">House access</h2>
        <dl class="kv">
          <div><dt>Wi-Fi (${p.work.wifi} Mbps)</dt><dd><code>${p.id}-guest</code> · Pass: <code>sociotels-${p.id}</code></dd></div>
          <div><dt>Door &amp; gate code</dt><dd>${cl.id || b.idCheckin ? html`<code>#4821</code> <span class="xsmall muted">(active from ${p.checkIn})</span>` : html`<span class="muted">Complete digital ID check-in above to unlock</span>`}</dd></div>
          <div><dt>Quiet hours</dt><dd>${p.work.quietHours}</dd></div>
        </dl></section>` : ''}
    </div>
    <div class="stack-5">
      ${active ? html`<section class="card card--pad stack-3"><h2 class="section-title" style="margin:0">${st === 'in-stay' ? 'In the house now' : 'Who’ll be around'}</h2>
        <p class="small"><strong>${around.people} guests</strong> · ${around.groups.map((g) => `${g.n} ${g.label}`).join(' · ')}</p>
        ${events.length ? html`<ul class="events">${events.map((e) => {
          const k = `${e.date}:${e.name}`;
          const going = (b.rsvps || []).includes(k);
          return html`<li><span>${fmtDayW(e.date)}</span><span>${e.name} <span class="muted">· ${e.time}</span></span><button class="chip ${going ? 'is-on' : ''}" data-rsvp="${k}" aria-pressed="${going}">${going ? 'Going' : 'RSVP'}</button></li>`;
        })}</ul>` : ''}</section>` : ''}
      <section class="card card--pad stack-3"><h2 class="section-title" style="margin:0">Manage</h2>
        <ul class="menu">
          ${active ? html`<li><a href="#/trips/${b.ref}?tab=extend">${icon('refresh')}Extend your stay</a></li>` : ''}
          <li><a href="#/trips/${b.ref}?tab=messages">${icon('chat')}Message the house</a></li>
          <li><button data-ics>${icon('calendar')}Add to calendar</button></li>
          <li><button data-receipt>${icon('download')}Download receipt</button></li>
          <li><a target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi, about booking ${b.ref}`)}">${icon('whatsapp')}WhatsApp the house</a></li>
          ${st === 'completed' ? html`<li><a href="#/stay/${p.id}">${icon('heart')}Book ${p.short} again</a></li>` : ''}
        </ul>
        ${st === 'upcoming' ? html`<div class="divider" style="padding-top:16px"><p class="xsmall muted" style="margin-bottom:12px">${saver ? 'Non-refundable rate: cancelling won’t refund this booking.' : hoursToIn > 48 ? 'Free cancellation until 48 hours before check-in.' : 'Less than 48 hours to check-in: the first night is non-refundable.'}</p><button class="btn btn--danger btn--sm" data-cancel>Cancel booking</button></div>` : ''}
      </section>
    </div>
  </div>`;
}

/* ---------------- messages ---------------- */
const who = (m, p) => ({ guest: 'You', host: `${p.short} team`, assistant: 'Instant answer', system: 'Sociotels' })[m.from];
export function msgHtml(m, p) {
  const time = new Date(m.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  if (m.from === 'system') return html`<div class="msg msg--system"><p>${m.text}</p></div>`;
  return html`<div class="msg msg--${m.from}"><span class="msg__who">${who(m, p)}</span><div class="msg__bubble">${m.text}</div><span class="msg__time">${time}</span></div>`;
}
function messages(b, p) {
  const t = state.threads[b.ref] || [];
  return html`<section class="chat card">
    <header class="chat__head"><span class="avatar avatar--accent" aria-hidden="true">${p.short[0]}</span><div><strong>${p.short} team</strong><p class="xsmall muted">Common questions get an instant answer; anything else goes to staff.</p></div></header>
    <div class="chat__log" data-log aria-live="polite" tabindex="0" aria-label="Conversation">${t.length ? t.map((m) => msgHtml(m, p)) : html`<p class="small muted" style="text-align:center">No messages yet. Say hello.</p>`}</div>
    <div class="chat__quick">${QUICK_QUESTIONS.map((q) => html`<button class="chip" data-quick="${q}">${q}</button>`)}</div>
    <form class="chat__form" data-chat><label class="sr" for="msg">Message</label><input class="input" id="msg" name="msg" placeholder="Write a message" autocomplete="off"><button class="btn" type="submit" aria-label="Send">${icon('send', 'icon-sm')}</button></form>
  </section>`;
}

/* ---------------- extend ---------------- */
function extend(b, p, st, n) {
  if (!['upcoming', 'in-stay'].includes(st)) return html`<div class="card card--pad"><p class="note">${icon('info')}<span>${st === 'cancelled' ? 'This booking was cancelled.' : 'This stay has ended.'} <a class="link" href="#/stay/${p.id}">Book ${p.short} again</a></span></p></div>`;
  const room = getRoom(p, currentAllocations(b)[0].roomId);
  return html`<div class="split">
    <section class="card card--pad stack-4"><h2 class="section-title" style="margin:0">Stay longer</h2>
      <p class="small muted">You check out on <strong>${fmtLong(b.checkOut)}</strong>. How many more nights?</p>
      <div class="chips" role="group" aria-label="Extra nights">${[1, 2, 3, 5, 7, 14].map((x) => html`<a class="chip ${x === n ? 'is-on' : ''}" href="#/trips/${b.ref}?tab=extend&n=${x}" ${x === n ? html`aria-current="true"` : ''}>+${x}</a>`)}</div>
      <div class="stack-3">${extensionResult(b, p, n)}</div>
    </section>
    <section class="card card--pad stack-3"><h2 class="section-title" style="margin:0">How it works</h2>
      <ul class="ticks small"><li>${icon('check', 'icon-sm')}We check your exact ${unitWord(room)} first, live.</li><li>${icon('check', 'icon-sm')}If it’s taken, choose fewer nights, another ${unitWord(room)}, or a different room type.</li><li>${icon('check', 'icon-sm')}If your whole stay reaches 7 or 28 nights, the extra nights get the long-stay rate.</li></ul></section>
  </div>`;
}
function extensionResult(b, p, n) {
  const o = extensionOptions({ inventory, booking: b, property: p, extra: n });
  const word = unitWord(o.room);
  if (o.sameBed) return html`<p class="note note--accent">${icon('check')}<span>Your ${word} is free until <strong>${fmtLong(o.to)}</strong>.</span></p>
    <div class="row-between"><span class="small">${plural(n, 'extra night')}, taxes included${o.sameBed.price.tier ? ` · ${o.sameBed.price.tier.label.toLowerCase()}` : ''}</span><strong class="num" style="font-size:20px">${inr(o.sameBed.price.amount)}</strong></div>
    <button class="btn btn--block" data-extend="${n}" data-amount="${o.sameBed.price.amount}">Extend and pay ${inr(o.sameBed.price.amount)}</button><p class="xsmall muted" style="text-align:center">Payment is simulated.</p>`;
  const opt = (title, sub, btn) => html`<div class="opt"><div><strong class="small">${title}</strong><p class="xsmall muted">${sub}</p></div>${btn}</div>`;
  return html`<p class="note note--warn">${icon('alert')}<span>Another guest has your ${word} for part of that time. Here’s what we can do:</span></p>
    ${o.maxSame ? opt(`Keep your ${word} for ${plural(o.maxSame.nights, 'more night')}`, `Until ${fmtDayW(o.maxSame.to)}`, html`<button class="btn btn--sm" data-extend="${o.maxSame.nights}" data-amount="${o.maxSame.price.amount}">${inr(o.maxSame.price.amount)}</button>`) : ''}
    ${o.switchTo.map((s) => opt(`Move to ${unitInfo(o.room, s.unit).label} for the extra nights`, `All ${plural(n, 'night')}; we’ll move your bags`, html`<button class="btn btn--secondary btn--sm" data-extend="${n}" data-amount="${s.price.amount}" data-room="${s.roomId}" data-unit="${s.unit}">${inr(s.price.amount)}</button>`))}
    ${o.upgrades.map((u) => opt(`Switch to the ${u.room.name}`, `${unitInfo(u.room, u.unit).label}, all ${plural(n, 'night')}`, html`<button class="btn btn--secondary btn--sm" data-extend="${n}" data-amount="${u.price.amount}" data-room="${u.roomId}" data-unit="${u.unit}">${inr(u.price.amount)}</button>`))}
    ${!o.maxSame && !o.switchTo.length && !o.upgrades.length ? opt(`Nothing free for all ${plural(n, 'night')}`, 'Try fewer nights, or ask about a waitlist.', html`<a class="btn btn--secondary btn--sm" href="#/trips/${b.ref}?tab=messages">Ask the house</a>`) : ''}`;
}

/* ---------------- feedback ---------------- */
const CATS = [['clean', 'Cleanliness'], ['people', 'Community'], ['work', 'Work setup'], ['value', 'Value']];
const TAGS = ['Felt safe', 'Easy to meet people', 'Good for calls', 'Quiet at night', 'Helpful staff', 'Would stay again'];
function feedback(b, p, st) {
  if (b.reviewed) {
    const r = state.reviews.find((x) => x.ref === b.ref);
    return html`<section class="card card--pad empty"><span class="empty__icon">${icon('check', 'icon-lg')}</span><h2>Thanks, ${firstName(b.guest.name)}</h2><p>Your review is live on the ${p.short} page.</p>
      ${r ? html`<article class="review is-mine" style="text-align:left;max-width:520px"><div class="row"><span class="avatar avatar--accent">${initials(r.name)}</span><strong class="small">${r.name}</strong><span class="rating" style="margin-left:auto">${icon('star')}${r.stars}.0</span></div><p class="small">${r.text}</p></article>` : ''}
      <div class="row"><a class="btn" href="#/stay/${p.id}">See it on the property page</a></div></section>`;
  }
  if (st !== 'completed') return html`<div class="card card--pad"><p class="note">${icon('clock')}<span>Feedback opens after you check out on ${fmtLong(b.checkOut)}. We’ll remind you on WhatsApp.</span></p></div>`;
  return html`<form class="card card--pad stack-5 fb" data-feedback novalidate><h2 class="section-title" style="margin:0">How was ${p.short}?</h2>
    <fieldset class="stars"><legend class="field__label">Overall</legend><div class="stars__row">${[1, 2, 3, 4, 5].map((i) => html`<input type="radio" name="stars" id="s${i}" value="${i}"><label for="s${i}" aria-label="${i} star${i > 1 ? 's' : ''}">${icon('star', 'icon-lg')}</label>`)}</div>
      <p class="field__error" id="err-stars" hidden></p></fieldset>
    <div class="grid-2">${CATS.map(([k, l]) => html`<fieldset class="scale"><legend class="field__label">${l}</legend><div class="segmented">${[1, 2, 3, 4, 5].map((i) => html`<label class="scale__opt"><input type="radio" name="${k}" value="${i}" ${i === 4 ? 'checked' : ''}><span>${i}</span></label>`)}</div></fieldset>`)}</div>
    <fieldset><legend class="field__label" style="margin-bottom:8px">What stood out?</legend><div class="chips">${TAGS.map((t) => html`<button type="button" class="chip" data-tag="${t}" aria-pressed="false">${t}</button>`)}</div></fieldset>
    <label class="field"><span class="field__label">Tell the next guest more <span class="muted">Optional</span></span><textarea class="input" name="text" rows="3" placeholder="What was it really like?"></textarea></label>
    <div><button class="btn" type="submit">Post review</button></div></form>`;
}

/* ---------------- events ---------------- */
export function mount(root, { params, query, refresh, go }) {
  const b = getBooking(params.ref);
  if (!b) return;
  const p = getProperty(b.propertyId);
  const tab = query.tab || 'overview';
  reveal(root.querySelectorAll('[data-pane] > *'));

  if (tab === 'messages') {
    markThreadSeen(b.ref);
    const log = $('[data-log]', root);
    log.scrollTop = log.scrollHeight;
    const send = async (text) => {
      log.insertAdjacentHTML('beforeend', String(msgHtml({ from: 'guest', text, at: Date.now() }, p)));
      const typing = document.createElement('div');
      typing.className = 'msg msg--host msg--typing'; typing.innerHTML = '<div class="msg__bubble"><i></i><i></i><i></i></div>';
      log.appendChild(typing); log.scrollTop = log.scrollHeight;
      await sendMessage(b.ref, text);
      refresh();
      const l = document.querySelector('[data-log]'); if (l) l.scrollTop = l.scrollHeight;
    };
    $('[data-chat]', root).addEventListener('submit', (e) => { e.preventDefault(); const i = e.target.msg; const v = i.value.trim(); if (v) { i.value = ''; send(v); } });
    $$('[data-quick]', root).forEach((c) => c.addEventListener('click', () => send(c.dataset.quick)));
  }

  root.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-ics]')) { downloadIcs(b); toast('Calendar file downloaded'); }
    else if (t.closest('[data-receipt]')) { downloadReceipt(b); toast('Receipt downloaded'); }
    else if (t.closest('[data-eta]')) {
      const when = t.closest('[data-eta]').dataset.eta;
      setChecklist(b.ref, 'eta', true);
      await sendMessage(b.ref, `Hi! I'll be arriving in the ${when.toLowerCase()} on ${fmtDayW(b.checkIn)}.`);
      toast('Arrival time shared with the house'); refresh();
    } else if (t.closest('[data-cancel]')) {
      const saver = b.rate === 'saver';
      const ok = await confirmDialog({ title: 'Cancel this booking?', body: `Booking ${b.ref} will be cancelled and released to other guests. ${saver ? 'This was a non-refundable rate, so no refund is due.' : 'Your refund follows the cancellation terms (simulated).'}`, yes: 'Cancel booking', no: 'Keep it', danger: true });
      if (ok) { await cancelBooking(b.ref); toast('Booking cancelled'); go('#/trips?tab=cancelled'); }
    } else if (t.closest('[data-extend]')) {
      const btn = t.closest('[data-extend]');
      const move = btn.dataset.unit ? { roomId: btn.dataset.room, unit: btn.dataset.unit } : null;
      btn.classList.add('is-loading'); btn.disabled = true;
      const r = await extendStay(b.ref, Number(btn.dataset.extend), Number(btn.dataset.amount), move);
      if (r.ok) { toast(`Extended to ${fmtDayW(b.checkOut)}`); go(`#/trips/${b.ref}`); }
      else { toast('That was just booked. Here are the latest options.', 'error'); refresh(); }
    } else if (t.closest('[data-rsvp]')) {
      const going = toggleEventRsvp(b.ref, t.closest('[data-rsvp]').dataset.rsvp);
      toast(going ? 'RSVP confirmed' : 'RSVP removed');
      refresh();
    } else if (t.closest('[data-tag]')) {
      const tg = t.closest('[data-tag]'); tg.setAttribute('aria-pressed', String(tg.getAttribute('aria-pressed') !== 'true'));
    }
  });
  root.addEventListener('change', (e) => { const c = e.target.closest('[data-check]'); if (c) { setChecklist(b.ref, c.dataset.check, c.checked); refresh(); } });
  const idForm = $('[data-id-form]', root);
  if (idForm) idForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(idForm);
    submitIdCheckin(b.ref, { idType: String(fd.get('idType')), idLast4: String(fd.get('idLast4')).trim() });
    toast('Digital ID verified — house access unlocked');
    refresh();
  });

  const fb = $('[data-feedback]', root);
  if (fb) fb.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(fb);
    const stars = Number(fd.get('stars'));
    if (!stars) { const er = $('#err-stars', root); er.innerHTML = String(html`${icon('alert', 'icon-sm')}Choose an overall rating.`); er.hidden = false; $('#s1', root).focus(); return; }
    const btn = fb.querySelector('[type=submit]'); btn.classList.add('is-loading');
    await submitReview(b.ref, { stars, cats: Object.fromEntries(CATS.map(([k]) => [k, Number(fd.get(k))])), tags: $$('[data-tag][aria-pressed="true"]', fb).map((x) => x.dataset.tag), text: String(fd.get('text') || '').trim() || 'Lovely stay.' });
    toast('Thanks! Your review is live.'); refresh();
  });
}
