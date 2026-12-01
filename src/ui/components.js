/** Shared UI building blocks. Each returns trusted HTML (via html``) and holds no state. */
import { html } from '../core/html.js';
import { inr, plural } from '../core/format.js';
import { fmtDay, fmtDayW, fmtRange, nightsBetween } from '../core/dates.js';
import { icon } from './icons.js';
import { photo } from './photo.js';
import { state, TODAY } from '../store.js';
import { EXTRAS, VOUCHERS } from '../data/catalog.js';
import { unreadForGuest, needsHost } from '../api.js';
import { statusOf, STATUS_LABEL } from '../domain/bookings.js';
import { FIT_LABEL } from '../domain/fit.js';
import { unitInfo } from '../domain/units.js';
import { quote, MEAL_PLANS, TAX_RATE } from '../domain/pricing.js';
import { unitsNeeded, partyLabel } from '../domain/occupancy.js';

/* ---------------- frame ---------------- */
const NAV = [['#/stays', 'Stays', 'search', 'stays'], ['#/workations', 'Workations', 'monitor', 'workations'], ['#/trips', 'Trips', 'bed', 'trips'], ['#/host', 'For hosts', 'grid', 'host']];

export function header(active) {
  const unread = unreadForGuest();
  const hostInbox = state.bookings.filter((b) => needsHost(b.ref)).length;
  const dot = (k) => (k === 'trips' && unread ? html`<span class="dot" aria-label="${unread} unread messages">${unread}</span>` : k === 'host' && hostInbox ? html`<span class="dot" aria-label="${hostInbox} waiting">${hostInbox}</span>` : '');
  return html`<header class="header" data-header><div class="container header__in">
      <a class="brand" href="#/" aria-label="Sociotels home">sociotels<i></i></a>
      <nav class="nav" aria-label="Main">${NAV.map(([href, label, , k]) => html`<a href="${href}" ${active === k ? html`aria-current="page"` : ''}>${label}${dot(k)}</a>`)}</nav>
      <button class="btn btn--quiet btn--sm header__guide" data-guide>${icon('question')}<span>Demo guide</span></button>
    </div></header>
    <nav class="tabbar" aria-label="Main">${[['#/', 'Home', 'home', 'home'], ...NAV].map(([href, label, ic, k]) => html`<a href="${href}" ${active === k ? html`aria-current="page"` : ''}>${icon(ic, 'icon-lg')}<span>${label === 'For hosts' ? 'Hosts' : label === 'Workations' ? 'Work' : label}</span>${dot(k)}</a>`)}</nav>`;
}

export function footer() {
  return html`<footer class="footer"><div class="container footer__in">
    <div><a class="brand" href="#/">sociotels<i></i></a>
      <p>Prototype for the Sociotels Product &amp; Technology Fellowship. Natura Backpackers is a real Sociotels property, used by name only; all other properties, prices, reviews and payments are demo data. Photos are representative, from Unsplash (see ATTRIBUTIONS.md).</p></div>
    <div class="footer__links"><a class="link link--plain" href="#/workations">Workations</a><a class="link link--plain" href="#/faq">FAQ</a><a class="link link--plain" href="#/policies">Policies</a><a class="link link--plain" href="#/contact">Contact</a><button class="link link--plain" data-guide>Demo guide</button><button class="link link--plain" data-reset>Reset demo data</button></div>
  </div></footer>`;
}

/* ---------------- small pieces ---------------- */
export const rating = (avg, n) => html`<span class="rating">${icon('star')}${avg}${n != null ? html` <span class="muted">(${n})</span>` : ''}</span>`;
export const statusTag = (st) => html`<span class="tag ${st === 'in-stay' ? 'tag--accent' : st === 'cancelled' ? 'tag--error' : ''}">${STATUS_LABEL[st]}</span>`;
export const backLink = (href, label) => html`<a class="back" href="${href}">${icon('left', 'icon-sm')}${label}</a>`;
export const empty = (ic, title, body, actions = '') => html`<div class="empty"><span class="empty__icon">${icon(ic, 'icon-lg')}</span><h2>${title}</h2><p>${body}</p>${actions ? html`<div class="row">${actions}</div>` : ''}</div>`;
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export function ratingFor(p) {
  const mine = state.reviews.filter((r) => r.propertyId === p.id);
  const n = p.reviews + mine.length;
  return { avg: ((p.rating * p.reviews + mine.reduce((s, r) => s + r.stars, 0)) / n).toFixed(1), n };
}

/** Price of a room type for the searched party: room only, flexible rate, all taxes in. */
export function offerFor(room, s = state.search) {
  const units = unitsNeeded(room, s);
  if (!units) return null;
  const nights = nightsBetween(s.checkIn, s.checkOut);
  const q = quote({ room, units, nights, guests: s.guests, catalog: { EXTRAS, VOUCHERS } });
  return { units, q, nights, room, perNight: Math.round(q.total / nights) };
}

/* ---------------- skeletons ---------------- */
export const skelCard = () => html`<div class="rcard" aria-hidden="true"><div class="skel rcard__media" style="aspect-ratio:4/3"></div><div class="rcard__body"><div class="skel skel-line" style="width:40%"></div><div class="skel skel-line" style="width:70%;height:18px"></div><div class="skel skel-line" style="width:90%"></div><div class="skel skel-line" style="width:55%"></div></div></div>`;

/* ---------------- booking flow ---------------- */
export const FLOW = [['room', 'Room', '#/book/room'], ['guest', 'Guest details', '#/book/guest'], ['review', 'Review', '#/book/review'], ['pay', 'Payment', '#/book/pay'], ['done', 'Confirmed']];

/** Persistent progress stepper. Completed steps are links, so the guest can go back and edit. */
export function stepper(current, { reached = current } = {}) {
  const idx = FLOW.findIndex((f) => f[0] === current);
  return html`<ol class="stepper" aria-label="Booking progress">${FLOW.map(([k, label, href], i) => {
    const st = i < idx ? 'is-done' : i === idx ? 'is-now' : '';
    const inner = html`<span class="n">${i < idx ? icon('check', 'icon-sm') : i + 1}</span><span class="label">${label}</span>`;
    return html`<li class="${st}" ${i === idx ? html`aria-current="step"` : ''}>${i < idx && href && reached !== 'done' ? html`<a href="${href}">${inner}</a>` : inner}</li>`;
  })}</ol>`;
}

/** Price lines + total, used in the summary, review and price-details sheet. */
export function priceLines(q, { deposit } = {}) {
  if (!q) return '';
  return html`<dl class="lines">${q.lines.map((l) => html`<div class="${l.kind === 'saving' ? 'is-saving' : ''}"><dt>${l.label}</dt><dd>${l.amount < 0 ? '−' : ''}${inr(Math.abs(l.amount))}</dd></div>`)}
      <div><dt>GST (${Math.round(TAX_RATE * 100)}%, demo placeholder)</dt><dd>${inr(q.tax)}</dd></div>
      <div class="is-zero"><dt>Booking fee</dt><dd>₹0</dd></div></dl>
    <div class="total"><span>Total</span><strong class="num" data-total>${inr(q.total)}</strong></div>
    ${deposit ? html`<p class="xsmall muted" style="text-align:right">Pay ${inr(q.deposit)} now, ${inr(q.total - q.deposit)} at check-in</p>` : html`<p class="xsmall muted" style="text-align:right">Includes all taxes. Nothing added later.</p>`}`;
}

/** Sticky booking summary: what you're booking, editable, and what you'll pay. */
export function summary({ property, room, draft, q, cta = '', compact = false }) {
  const nights = nightsBetween(draft.checkIn, draft.checkOut);
  return html`<aside class="summary card" aria-label="Your booking">
    <div class="summary__head">${photo(property.hero, { ratio: '1x1', sizes: '76px' })}<div><h3>${property.name}</h3><p class="xsmall muted">${property.area}, ${property.city}</p></div></div>
    <div class="edit-row"><div><span class="strong">${fmtDayW(draft.checkIn)} → ${fmtDayW(draft.checkOut)}</span><span class="muted">${plural(nights, 'night')} · ${partyLabel({ adults: draft.adults, children: draft.children, rooms: draft.units.length || 1 })}</span></div><a class="link" href="#/book/room?edit=dates">Edit</a></div>
    <div class="edit-row"><div><span class="strong">${room.name}</span><span class="muted">${draft.units.length ? draft.units.map((u) => unitInfo(room, u).label).join(', ') : 'Not chosen yet'}</span>
      <span class="muted">${q ? `${q.plan.label} · ${MEAL_PLANS[draft.meal || 'none'].label}` : ''}</span></div>${compact ? html`<a class="link" href="#/book/room">Edit</a>` : ''}</div>
    ${q ? priceLines(q, { deposit: draft.payMode === 'deposit' }) : html`<p class="small muted">Choose your ${room.type === 'dorm' ? 'beds' : 'room'} to see the total.</p>`}
    ${cta}
  </aside>`;
}

/** Bottom bar on phones and tablets: total + main action, tap the total for full details. */
export const mobileBar = (q, cta) => html`<div class="mbar">${q ? html`<button class="mbar__price" data-price-details type="button"><strong class="num">${inr(q.total)}</strong><span>Price details</span></button>` : html`<span class="small muted">Choose to see price</span>`}${cta}</div>`;

/* ---------------- result card ---------------- */
export function resultCard({ property: p, fit, nights, offer, freeCount, compare, reason = 'Full for these dates' }) {
  const r = ratingFor(p);
  const soldOut = !offer;
  return html`<article class="rcard ${soldOut ? 'is-out' : ''}">
    <a class="rcard__media" href="#/stay/${p.id}" tabindex="-1" aria-hidden="true">${photo(p.hero, { ratio: '4x3', sizes: '(max-width: 640px) 100vw, 320px', vt: `ph-${p.id}` })}
      ${p.real ? html`<span class="rcard__flag">Sociotels flagship</span>` : ''}</a>
    <div class="rcard__body">
      <div class="row-between"><p class="eyebrow">${p.area} · ${p.city}</p>${rating(r.avg, r.n)}</div>
      <h3 class="rcard__title"><a href="#/stay/${p.id}">${p.name}</a></h3>
      <p class="rcard__pitch">${p.pitch}</p>
      ${fit.reasons.length ? html`<ul class="rcard__why">${fit.reasons.slice(0, 2).map((x) => html`<li>${icon('check', 'icon-sm')}${x}</li>`)}</ul>` : ''}
      ${fit.misses.length && offer ? html`<p class="rcard__miss">${icon('info', 'icon-sm')}${fit.misses[0]}</p>` : ''}
      <div class="rcard__foot">
        ${soldOut ? html`<p class="small ${reason.startsWith('Full') ? '' : 'muted'}" style="${reason.startsWith('Full') ? 'color:var(--error)' : ''}">${reason}</p>`
        : html`<div class="price"><span class="price__main num">${inr(offer.perNight)} <small>/ night</small></span><span class="price__sub num">${offer.units > 1 ? `${offer.units} ${offer.room.type === 'dorm' ? 'beds' : 'rooms'} · ` : ''}${inr(offer.q.total)} for ${plural(nights, 'night')} · taxes included</span></div>`}
        <div class="rcard__actions">
          ${!soldOut && freeCount <= 3 ? html`<span class="tag tag--warn">${freeCount} left at this price</span>` : fit.level === 'strong' ? html`<span class="tag tag--accent">${FIT_LABEL.strong}</span>` : ''}
          <label class="rcard__cmp"><input type="checkbox" data-compare="${p.id}" ${compare ? 'checked' : ''}> Compare</label>
        </div>
      </div>
    </div>
  </article>`;
}

/* ---------------- trip card ---------------- */
export function tripCard(b, property, room) {
  const st = statusOf(b, TODAY);
  const nights = nightsBetween(b.checkIn, b.checkOut);
  const done = st === 'in-stay' ? Math.min(nights, nightsBetween(b.checkIn, TODAY)) : 0;
  const unread = (state.threads[b.ref] || []).filter((m) => m.from === 'host' && !m.seen).length;
  return html`<a class="tcard" href="#/trips/${b.ref}">
    ${photo(property.hero, { ratio: '4x3', sizes: '(max-width: 640px) 100vw, 360px' })}
    <div class="tcard__body">
      <div class="row-between">${statusTag(st)}<span class="xsmall muted mono">${b.ref}</span></div>
      <h3>${property.name}</h3>
      <p class="small muted">${fmtRange(b.checkIn, b.checkOut)} · ${plural(nights, 'night')} · ${room.name}</p>
      ${st === 'in-stay' ? html`<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${nights}" aria-valuenow="${done}" aria-label="Night ${done + 1} of ${nights}"><span style="width:${(done / nights) * 100}%"></span></div><p class="xsmall muted">Night ${done + 1} of ${nights}</p>` : ''}
      ${unread ? html`<p class="row small strong" style="color:var(--accent);gap:6px">${icon('chat', 'icon-sm')}<span>${plural(unread, 'new message')}</span></p>` : ''}
    </div>
  </a>`;
}

/* ---------------- demo guide ---------------- */
export function demoGuide() {
  const steps = [
    ['Search', 'Type “quiet place in Kerala to work for 3 weeks under 2000” in Where and pick “Use this trip”. Or choose dates and 2 adults + 1 child.', '#/'],
    ['Compare results', 'Filter, sort, tick Compare on two stays.', '#/stays'],
    ['Pick a room', 'Choose beds on the map (dorms) or split guests across rooms, then a meal plan and a cancellation option.', '#/stay/natura'],
    ['Review and pay', 'Card 4000 0000 0000 0002 or net banking “Test Bank (always fails)” shows the error and retry. 4111 1111 1111 1111 or any name@bank succeeds.', null],
    ['Extend a stay', 'Trips → Natura (staying now) → Extend: +2 nights works, +5 shows alternatives.', '#/trips/SOC-M4X8A?tab=extend'],
    ['Talk to the house', 'Ask something unusual, then reply as staff from For hosts.', '#/trips/SOC-M4X8A?tab=messages'],
    ['Leave feedback', 'A past stay → Feedback. It appears on the property page.', '#/trips/SOC-H7K2Q?tab=feedback'],
  ];
  return html`<div class="guide stack-4"><div><p class="eyebrow">For reviewers</p><h2>Demo guide</h2><p class="small muted">Demo data lives in this browser only. No real payments.</p></div>
    <ol class="guide__steps">${steps.map(([t, d, href], i) => html`<li><span class="guide__n">${i + 1}</span><div><strong>${t}</strong><p class="small muted">${d}</p></div>${href ? html`<a class="btn btn--secondary btn--sm" href="${href}" data-close>Go</a>` : ''}</li>`)}</ol>
    <dl class="kv small"><div><dt>Vouchers</dt><dd><code>WELCOME10</code> <code>STAY-1500</code></dd></div><div><dt>Card OK</dt><dd><code>4111 1111 1111 1111</code></dd></div><div><dt>Card declined</dt><dd><code>4000 0000 0000 0002</code></dd></div></dl>
    <button class="btn btn--secondary btn--sm" data-reset>${icon('refresh', 'icon-sm')} Reset demo data</button></div>`;
}

