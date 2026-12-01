/**
 * PROPERTY DETAILS: builds trust in the order a guest checks things:
 * photos → is it right for me → rooms and the real price → amenities → policies → reviews → location.
 * A sticky booking card keeps the price and the next step in view.
 */
import { html, $, $$ } from '../core/html.js';
import { inr, plural, hash } from '../core/format.js';
import { nightsBetween, fmtDayW, fmtRange } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { photo, photoMeta } from '../ui/photo.js';
import { rating, ratingFor, offerFor, empty, backLink, initials } from '../ui/components.js';
import { searchBar, bindSearchBar } from '../ui/search.js';
import { openDialog } from '../ui/overlay.js';
import { state, save } from '../store.js';
import { getProperty, SAMPLE_REVIEWS, AMENITY_LABELS, WHATSAPP, POLICIES } from '../data/catalog.js';
import { inventory } from '../api.js';
import { fitFor } from '../domain/fit.js';
import { RATE_PLANS } from '../domain/pricing.js';
import { whosAround, eventsDuring } from '../domain/community.js';
import { unitsNeeded, whyNot, partyLabel } from '../domain/occupancy.js';

export const title = ({ params }) => (getProperty(params.id) || {}).name || 'Stay';

export function reviewsFor(p) {
  const mine = state.reviews.filter((r) => r.propertyId === p.id).map((r) => ({ ...r, who: 'Verified stay', when: 'Just now', mine: true }));
  const shift = hash(p.id) % SAMPLE_REVIEWS.length;
  const sample = [...SAMPLE_REVIEWS.slice(shift), ...SAMPLE_REVIEWS.slice(0, shift)].map((r, i) => ({ ...r, when: `${i + 1} month${i ? 's' : ''} ago` }));
  return [...mine, ...sample];
}

export function skeleton() {
  return html`<section class="container page"><div class="skel skel-line" style="width:120px"></div>
    <div class="skel" style="height:36px;width:60%;margin:16px 0 24px;border-radius:10px"></div>
    <div class="gallery"><div class="skel g-main"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div></div></section>`;
}

const SECTIONS = [['overview', 'Overview'], ['rooms', 'Rooms'], ['amenities', 'Amenities'], ['policies', 'Policies'], ['reviews', 'Reviews'], ['location', 'Location']];

export function render({ params }) {
  const p = getProperty(params.id);
  if (!p) return html`<section class="container page">${empty('alert', 'We couldn’t find that stay', 'It may have been removed from the demo.', html`<a class="btn" href="#/stays">See all stays</a>`)}</section>`;
  const s = state.search;
  const nights = nightsBetween(s.checkIn, s.checkOut);
  const avail = inventory.roomAvailability(p, s.checkIn, s.checkOut);
  const bookable = avail.filter(({ room, free }) => { const n = unitsNeeded(room, s); return n && free.length >= n; });
  const fit = fitFor(p, { ...s, nights }, bookable);
  const offers = bookable.map(({ room }) => offerFor(room, s)).sort((a, b) => a.q.total - b.q.total);
  const best = offers[0];
  const r = ratingFor(p);
  const around = whosAround(p, s.checkIn, s.checkOut);
  const events = eventsDuring(p, s.checkIn, s.checkOut, 4);
  const g = p.gallery;

  return html`<section class="container page prop">
    ${backLink('#/stays', 'All stays')}
    <header class="prop__head">
      <div><h1 class="h-page">${p.name}</h1>
        <p class="prop__meta">${rating(r.avg, r.n)}<span aria-hidden="true">·</span><span>${p.area}, ${p.city}</span>${p.real ? html`<span class="tag tag--accent">Sociotels flagship</span>` : html`<span class="tag">Demo listing</span>`}</p></div>
      <a class="btn btn--secondary btn--sm" target="_blank" rel="noopener" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hi! I have a question about ${p.name}.`)}">${icon('whatsapp', 'icon-sm')} Ask a question</a>
    </header>

    <div class="gallery">
      <button class="g-main" data-photo="0" aria-label="Open photo 1 of ${g.length}: ${photoMeta(g[0]).alt}">${photo(g[0], { ratio: '3x2', sizes: '(max-width: 860px) 100vw, 60vw', eager: true, vt: `ph-${p.id}` })}</button>
      ${g.slice(1, 5).map((k, i) => html`<button data-photo="${i + 1}" aria-label="Open photo ${i + 2}: ${photoMeta(k).alt}">${photo(k, { ratio: '3x2', sizes: '25vw' })}</button>`)}
      <button class="btn btn--secondary btn--sm gallery__all" data-photo="0">${icon('grid', 'icon-sm')} All ${g.length} photos</button>
    </div>
    <p class="xsmall muted gallery__note">Representative photos for this ${p.real ? 'prototype; Natura’s own photos would replace them' : 'demo listing'}.</p>

    <nav class="subnav" aria-label="On this page">${SECTIONS.map(([id, l]) => html`<a href="#${id}" data-jump="${id}">${l}</a>`)}</nav>

    <div class="prop__layout">
      <div class="prop__main">
        <section id="overview" class="psec">
          <p class="prop__pitch">${p.pitch} ${p.note}</p>
          <ul class="facts">
            <li>${icon('clock')}<span><strong>Check-in ${p.checkIn}</strong><small>Check-out ${p.checkOut}</small></span></li>
            <li>${icon('wifi')}<span><strong>${p.work.wifi} Mbps Wi-Fi</strong><small>${p.work.desks} desks${p.work.backup ? ', power backup' : ''}</small></span></li>
            <li>${icon('shield')}<span><strong>${p.safety[0]}</strong><small>${p.safety[1]}</small></span></li>
          </ul>
          ${fit.reasons.length || fit.misses.length ? html`<div class="fitbox"><p class="strong">For your trip</p>
            <ul class="ticks">${fit.reasons.map((x) => html`<li>${icon('check', 'icon-sm')}${x}</li>`)}${fit.misses.map((x) => html`<li class="is-miss">${icon('info', 'icon-sm')}${x}</li>`)}</ul></div>` : ''}
          <div class="around">
            <p class="strong">Who’s around, ${fmtRange(s.checkIn, s.checkOut)}</p>
            <p class="small muted">${around.people} guests · ${around.groups.map((x) => `${x.n} ${x.label}`).join(' · ')}. Counts only, never names.</p>
            ${events.length ? html`<ul class="events">${events.map((e) => html`<li><span>${fmtDayW(e.date)}</span><span>${e.name}</span><span class="muted">${e.time}</span></li>`)}</ul>` : ''}
          </div>
        </section>

        <section id="rooms" class="psec">
          <h2 class="section-title">Choose a room</h2>
          <p class="small muted" style="margin:-8px 0 16px">${fmtRange(s.checkIn, s.checkOut)} · ${plural(nights, 'night')} · ${partyLabel(s)}. Prices include taxes.</p>
          <div class="rooms">${avail.map(({ room, free }) => roomRow(p, room, free, s, nights))}</div>
        </section>

        <section id="amenities" class="psec"><h2 class="section-title">Amenities</h2>
          <ul class="amenities">${p.amenities.map((a) => html`<li>${icon(a)}${AMENITY_LABELS[a]}</li>`)}</ul></section>

        <section id="policies" class="psec"><h2 class="section-title">Policies</h2>
          <dl class="policies">
            <div><dt>Check-in and out</dt><dd>Check-in from ${p.checkIn}, check-out by ${p.checkOut}. Quiet hours ${p.work.quietHours}.</dd></div>
            <div><dt>Cancellation</dt><dd><strong>${RATE_PLANS.flex.label}:</strong> ${RATE_PLANS.flex.note}<br><strong>${RATE_PLANS.saver.label}:</strong> ${RATE_PLANS.saver.note}</dd></div>
            <div><dt>Children</dt><dd>${POLICIES.children}</dd></div>
            <div><dt>ID</dt><dd>${POLICIES.id}</dd></div>
            <div><dt>Pets and smoking</dt><dd>${POLICIES.pets} ${POLICIES.smoking}</dd></div>
          </dl></section>

        <section id="reviews" class="psec">
          <div class="row-between"><h2 class="section-title" style="margin:0">Reviews</h2><span class="row"><span class="score">${r.avg}</span><span class="small muted">${r.n} verified stays</span></span></div>
          <div class="cats">${[['Cleanliness', 0.1], ['Community', 0.2], ['Location', 0.15], ['Value', 0]].map(([l, d]) => { const v = Math.min(5, Number(r.avg) + d).toFixed(1); return html`<div><span class="small">${l}</span><span class="bar"><i style="width:${(v / 5) * 100}%"></i></span><span class="small num">${v}</span></div>`; })}</div>
          <div class="reviews">${reviewsFor(p).slice(0, 4).map((v) => html`<article class="review ${v.mine ? 'is-mine' : ''}"><div class="row"><span class="avatar ${v.mine ? 'avatar--accent' : ''}" aria-hidden="true">${initials(v.name)}</span><div><strong class="small">${v.name}</strong><p class="xsmall muted">${v.who} · ${v.when}</p></div><span class="rating" style="margin-left:auto">${icon('star')}${v.stars}.0</span></div><p class="small">${v.text}</p></article>`)}</div>
          <p class="xsmall muted">Sample reviews written for the prototype; reviews you post in the demo appear first.</p>
        </section>

        <section id="location" class="psec"><h2 class="section-title">Location</h2>
          <div class="map card"><iframe title="Map of ${p.area}, ${p.city}"
            src="https://www.openstreetmap.org/export/embed.html?bbox=${p.geo[1] - 0.012},${p.geo[0] - 0.007},${p.geo[1] + 0.012},${p.geo[0] + 0.007}&layer=mapnik&marker=${p.geo[0]},${p.geo[1]}"></iframe></div>
          <p class="small" style="margin-top:12px"><strong>${p.address}</strong> <span class="muted">(approximate area)</span> · <a class="link" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${p.geo[0]}&mlon=${p.geo[1]}#map=16/${p.geo[0]}/${p.geo[1]}">Open map</a></p>
          <ul class="nearby">${p.nearby.map(([n, d]) => html`<li><span>${n}</span><span class="muted">${d}</span></li>`)}</ul>
        </section>
      </div>

      <aside class="prop__aside"><div class="bookcard card">
        ${best ? html`<div class="price"><span class="price__main num">${inr(best.perNight)} <small>/ night</small></span><span class="price__sub num">${inr(best.q.total)} total · taxes included</span></div>`
        : html`<p class="strong">Full for these dates</p><p class="small muted">Try other dates or fewer guests.</p>`}
        ${searchBar({ noWhere: true, label: 'Update' })}
        <a class="btn btn--block btn--lg" href="#rooms" data-jump="rooms">${best ? 'Choose a room' : 'See rooms'}</a>
        <p class="xsmall muted" style="text-align:center">No payment yet · no booking fee</p>
      </div></aside>
    </div>
  </section>`;
}

function roomRow(p, room, free, s, nights) {
  const need = unitsNeeded(room, s);
  const reason = need ? (free.length < need ? (free.length ? `Only ${free.length} free, you need ${need}` : 'Full for these dates') : '') : whyNot(room, s);
  const offer = need && !reason ? offerFor(room, s) : null;
  return html`<article class="room ${reason ? 'is-off' : ''}">
    ${photo(room.photo, { ratio: '3x2', sizes: '(max-width: 640px) 100vw, 220px' })}
    <div class="room__body">
      <h3>${room.name}${room.women ? html` <span class="tag">Female only</span>` : ''}</h3>
      <p class="small muted">${room.type === 'dorm' ? `Priced per bed · ${room.units} beds · adults only` : `Sleeps up to ${room.sleeps}`} · ${room.ac ? 'Air-conditioned' : 'Fan-cooled'}</p>
      <ul class="room__feat">${room.features.slice(0, 3).map((f) => html`<li>${f}</li>`)}</ul>
    </div>
    <div class="room__side">
      ${offer ? html`<div class="price"><span class="price__main num">${inr(offer.perNight)} <small>/ night</small></span><span class="price__sub num">${inr(offer.q.total)} · ${need} ${room.type === 'dorm' ? (need === 1 ? 'bed' : 'beds') : need === 1 ? 'room' : 'rooms'} · ${plural(nights, 'night')}</span></div>
        ${free.length <= 2 ? html`<span class="tag tag--warn">${free.length} left</span>` : ''}
        <button class="btn btn--sm" data-room="${room.id}">Select</button>`
      : html`<p class="small" style="color:var(--muted)">${reason}</p>`}
    </div>
  </article>`;
}

/** Start a booking for a room type. Keeps earlier choices if the guest returns to the same property. */
export function startDraft(propertyId, roomId) {
  const s = state.search;
  const prev = state.draft && state.draft.propertyId === propertyId ? state.draft : null;
  const prof = state.profile || {};
  state.draft = {
    propertyId, roomId, units: [], checkIn: s.checkIn, checkOut: s.checkOut,
    adults: s.adults, children: s.children, guests: s.guests, split: [],
    rate: prev ? prev.rate : 'flex', meal: prev ? prev.meal : 'none',
    extras: prev ? prev.extras : {}, voucher: prev ? prev.voucher : '', holdUntil: null, holdSelection: null, payMode: 'full', method: 'upi',
    guest: prev ? prev.guest : { ...prof, purpose: s.purposes[0] || '' },
  };
  save();
}

function lightbox(p, start) {
  const g = p.gallery;
  let i = start;
  const view = () => html`<figure class="lb__fig">${photo(g[i], { ratio: '3x2', sizes: '90vw', eager: true })}<figcaption class="small"><span>${photoMeta(g[i]).alt}</span><span class="muted">${i + 1} / ${g.length} · Photo: ${photoMeta(g[i]).by}, Unsplash</span></figcaption></figure>`;
  const d = openDialog(html`<h2 class="sr">Photos of ${p.name}</h2><div class="lb"><button class="icon-btn icon-btn--outline lb__nav" data-lb="-1" aria-label="Previous photo">${icon('left')}</button><div data-lb-view aria-live="polite">${view()}</div><button class="icon-btn icon-btn--outline lb__nav" data-lb="1" aria-label="Next photo">${icon('right')}</button></div>
    <div class="lb__thumbs">${g.map((k, j) => html`<button data-lb-go="${j}" aria-label="Photo ${j + 1}" aria-current="${j === i}">${photo(k, { ratio: '3x2', sizes: '96px' })}</button>`)}</div>`, { label: 'Photo gallery', full: true, sheet: false });
  const show = (n) => { i = (n + g.length) % g.length; $('[data-lb-view]', d).innerHTML = String(view()); $$('[data-lb-go]', d).forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.lbGo) === i))); };
  d.addEventListener('click', (e) => { const b = e.target.closest('[data-lb]'); if (b) show(i + Number(b.dataset.lb)); const t = e.target.closest('[data-lb-go]'); if (t) show(Number(t.dataset.lbGo)); });
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(i + 1); if (e.key === 'ArrowLeft') show(i - 1); });
}

export function mount(root, { params, go, refresh }) {
  const p = getProperty(params.id);
  if (!p) return;
  const off = bindSearchBar(root, { onSearch: refresh });
  $$('[data-room]', root).forEach((b) => b.addEventListener('click', () => { startDraft(p.id, b.dataset.room); go('#/book/room'); }));
  $$('[data-photo]', root).forEach((b) => b.addEventListener('click', () => lightbox(p, Number(b.dataset.photo))));
  $$('[data-jump]', root).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); $(`#${a.dataset.jump}`, root).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }));
  // highlight the section currently in view in the sub-navigation
  const links = $$('.subnav a', root);
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) links.forEach((l) => l.classList.toggle('is-on', l.dataset.jump === en.target.id));
  }, { rootMargin: '-40% 0px -55% 0px' });
  $$('.psec', root).forEach((sec) => io.observe(sec));
  return () => { off(); io.disconnect(); };
}
