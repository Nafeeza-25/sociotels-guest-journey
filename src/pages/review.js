/**
 * STEP 3 · REVIEW
 * The whole booking on one screen before any money moves: what, when, who, every rupee of
 * the price, and exactly what happens if plans change. Each block has an Edit link that goes
 * back to its step with everything kept.
 */
import { html, $ } from '../core/html.js';
import { inr, plural } from '../core/format.js';
import { addDays, fmtDayW, fmtLong, nightsBetween } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { photo } from '../ui/photo.js';
import { stepper, mobileBar, backLink, priceLines } from '../ui/components.js';
import { startHoldTimer } from '../ui/hold.js';
import { openDialog } from '../ui/overlay.js';
import { tweenNumber } from '../ui/motion.js';
import { save } from '../store.js';
import { VOUCHERS, POLICIES } from '../data/catalog.js';
import { quoteDraft } from '../api.js';
import { unitInfo } from '../domain/units.js';
import { MEAL_PLANS, RATE_PLANS } from '../domain/pricing.js';
import { ctxOf, noDraft } from './room.js';
import { validate } from './guest.js';

export const title = () => 'Review your booking';

/** Plain-language cancellation terms with real dates. */
export function cancellationText(rate, checkIn, checkInTime) {
  if (!RATE_PLANS[rate].refundable) return html`<p><strong>Non-refundable.</strong> If you cancel or don’t arrive, the full amount is kept. In exchange, you paid 10% less.</p>`;
  const until = addDays(checkIn, -2);
  return html`<p><strong>Free cancellation until ${fmtLong(until)}, ${checkInTime}.</strong> Full refund to your original payment method within 5–7 days.</p>
    <p class="muted">After that, the first night is charged and the rest refunded. No-shows are charged the first night.</p>`;
}

export function render() {
  const c = ctxOf();
  if (!c || !c.d.units.length) return noDraft();
  const { d, property, room } = c;
  if (Object.keys(validate(d.guest, room)).length) { location.hash = '#/book/guest'; return html``; }
  const q = quoteDraft();
  const nights = nightsBetween(d.checkIn, d.checkOut);
  const g = d.guest;
  const cta = html`<button class="btn btn--block btn--lg" data-continue ${d.agreed ? '' : 'aria-disabled="true"'}>Continue to payment</button>`;

  return html`<section class="container page flow">
    ${stepper('review')}
    <div class="flow__layout">
      <div class="flow__main stack-5">
        <div>${backLink('#/book/guest', 'Guest details')}<div class="row-between" style="margin-top:8px"><h1 class="h-page">Review your booking</h1><p class="hold small" data-hold>${icon('clock', 'icon-sm')} Held for <strong class="num" data-hold-time>10:00</strong></p></div></div>

        <section class="card card--pad review-block" aria-labelledby="r-stay">
          <div class="row-between"><h2 id="r-stay" class="section-title" style="margin:0">Your stay</h2><a class="link" href="#/book/room">Edit</a></div>
          <div class="review-stay">${photo(property.hero, { ratio: '4x3', sizes: '160px' })}
            <div><h3>${property.name}</h3><p class="small muted">${property.address}</p></div></div>
          <dl class="kv">
            <div><dt>Check-in</dt><dd>${fmtDayW(d.checkIn)}, from ${property.checkIn}</dd></div>
            <div><dt>Check-out</dt><dd>${fmtDayW(d.checkOut)}, by ${property.checkOut}</dd></div>
            <div><dt>${room.name}</dt><dd>${d.units.map((u, i) => html`${unitInfo(room, u).label}${room.type === 'private' && d.split[i] ? ` (${plural(d.split[i].adults + d.split[i].children, 'guest')})` : ''}${i < d.units.length - 1 ? ', ' : ''}`)}</dd></div>
            <div><dt>Guests</dt><dd>${plural(d.adults, 'adult')}${d.children ? `, ${plural(d.children, 'child', 'children')}` : ''}</dd></div>
            <div><dt>Meals</dt><dd>${MEAL_PLANS[d.meal].label}</dd></div>
            <div><dt>Rate</dt><dd>${RATE_PLANS[d.rate].label}</dd></div>
          </dl>
        </section>

        <section class="card card--pad review-block" aria-labelledby="r-guest">
          <div class="row-between"><h2 id="r-guest" class="section-title" style="margin:0">Lead guest</h2><a class="link" href="#/book/guest">Edit</a></div>
          <dl class="kv"><div><dt>Name</dt><dd>${g.name}</dd></div><div><dt>Email</dt><dd>${g.email}</dd></div><div><dt>Mobile</dt><dd>${g.phone}</dd></div>
            ${g.arrival && g.arrival !== 'Not sure yet' ? html`<div><dt>Arriving</dt><dd>${g.arrival}</dd></div>` : ''}${g.notes ? html`<div><dt>Requests</dt><dd>${g.notes}</dd></div>` : ''}</dl>
        </section>

        <section class="card card--pad review-block" aria-labelledby="r-price">
          <h2 id="r-price" class="section-title" style="margin:0">Price</h2>
          <p class="small muted">${plural(nights, 'night')} · nightly rate ${inr(room.price)} per ${room.type === 'dorm' ? 'bed' : 'room'} before tax</p>
          <div data-lines>${priceLines(q, { deposit: d.payMode === 'deposit' })}</div>
          <div class="voucher"><label class="field" style="flex:1"><span class="field__label">Voucher or partner code</span><input class="input" name="voucher" value="${d.voucher}" placeholder="e.g. WELCOME10" autocomplete="off"></label><button class="btn btn--secondary" type="button" data-voucher>Apply</button></div>
          <p class="small" data-vmsg aria-live="polite">${d.voucher && VOUCHERS[d.voucher] ? html`<span style="color:var(--accent)">${icon('check', 'icon-sm')} ${VOUCHERS[d.voucher].label}</span>` : ''}</p>
          <fieldset><legend class="field__label" style="margin-bottom:8px">When to pay</legend><div class="choices choices--2">
            <label class="choice"><input type="radio" name="payMode" value="full" ${d.payMode !== 'deposit' ? 'checked' : ''}><span class="choice__mark"></span><span class="choice__body"><span class="choice__title">Pay now</span><span class="choice__desc">Nothing to pay at the property</span></span><span class="choice__aside num">${inr(q.total)}</span></label>
            <label class="choice"><input type="radio" name="payMode" value="deposit" ${d.payMode === 'deposit' ? 'checked' : ''}><span class="choice__mark"></span><span class="choice__body"><span class="choice__title">Pay 30% now</span><span class="choice__desc">${inr(q.total - q.deposit)} at check-in</span></span><span class="choice__aside num">${inr(q.deposit)}</span></label>
          </div></fieldset>
        </section>

        <section class="card card--pad review-block stack-3" aria-labelledby="r-policy">
          <h2 id="r-policy" class="section-title" style="margin:0">If your plans change</h2>
          <div class="small stack-2">${cancellationText(d.rate, d.checkIn, property.checkIn)}</div>
          <ul class="ticks small"><li>${icon('check', 'icon-sm')}${POLICIES.id}</li><li>${icon('check', 'icon-sm')}Quiet hours ${property.work.quietHours}. ${POLICIES.smoking}</li>${d.children ? html`<li>${icon('check', 'icon-sm')}${POLICIES.children}</li>` : ''}</ul>
          <label class="check"><input type="checkbox" name="agree" ${d.agreed ? 'checked' : ''}> I’ve read the cancellation terms and house rules.</label>
          <p class="field__error" data-agree-err hidden>${icon('alert', 'icon-sm')}Please confirm to continue.</p>
        </section>

        <div class="only-desktop-flow">${cta}</div>
      </div>
      <div class="flow__aside"><aside class="summary card"><p class="eyebrow">You’ll pay</p>
        <div class="total" style="border:0;padding:0"><span>${d.payMode === 'deposit' ? 'Now (30%)' : 'Total'}</span><strong class="num" data-due>${inr(d.payMode === 'deposit' ? q.deposit : q.total)}</strong></div>
        <p class="xsmall muted">${d.payMode === 'deposit' ? `${inr(q.total - q.deposit)} at check-in · ` : ''}All taxes included · ₹0 booking fee</p>${cta}</aside></div>
    </div>
    ${mobileBar(q, cta)}
  </section>`;
}

export function mount(root, { go, refresh }) {
  const c = ctxOf();
  if (!c || !c.d.units.length) return;
  const { d } = c;
  const stop = startHoldTimer(root, go);
  const before = quoteDraft().total;

  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'payMode') { d.payMode = t.value; save(); refresh(); }
    if (t.name === 'agree') { d.agreed = t.checked; save(); $('[data-agree-err]', root).hidden = true; root.querySelectorAll('[data-continue]').forEach((b) => b.toggleAttribute('aria-disabled', !t.checked)); }
  });
  root.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-voucher]')) {
      const code = root.querySelector('[name=voucher]').value.trim().toUpperCase();
      const msg = $('[data-vmsg]', root);
      if (code && !VOUCHERS[code]) { msg.innerHTML = String(html`<span style="color:var(--error)">That code isn’t valid. Try WELCOME10.</span>`); return; }
      d.voucher = code; save(); refresh();
      const el = document.querySelector('[data-total]');
      if (el) tweenNumber(el, before, quoteDraft().total, inr);
      return;
    }
    if (t.closest('[data-price-details]')) { openDialog(html`<h2>Price details</h2>${priceLines(quoteDraft(), { deposit: d.payMode === 'deposit' })}`, { label: 'Price details' }); return; }
    if (t.closest('[data-continue]')) {
      if (!d.agreed) { const err = $('[data-agree-err]', root); err.hidden = false; root.querySelector('[name=agree]').focus(); return; }
      go('#/book/pay');
    }
  });
  root.querySelector('[name=voucher]').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-voucher]').click(); } });
  return stop;
}
