/**
 * STEP 4 · PAYMENT (simulated)
 * UPI, card or net banking. A clear processing state, and a failure state that says what
 * happened, that no money moved, and how to retry. In production this hands off to a hosted
 * gateway checkout (Razorpay / Cashfree): card data never touches our servers, and the booking
 * is confirmed by the gateway's signed webhook.
 */
import { html, $, $$ } from '../core/html.js';
import { inr } from '../core/format.js';
import { icon } from '../ui/icons.js';
import { stepper, summary, backLink } from '../ui/components.js';
import { startHoldTimer } from '../ui/hold.js';
import { openDialog, closeDialog } from '../ui/overlay.js';
import { popIn } from '../ui/motion.js';
import { state, save } from '../store.js';
import { quoteDraft, payAndConfirm } from '../api.js';
import { ctxOf, noDraft } from './room.js';
import { validate as validateGuest } from './guest.js';

export const title = () => 'Payment';

const BANKS = [['sbi', 'State Bank of India'], ['hdfc', 'HDFC Bank'], ['icici', 'ICICI Bank'], ['axis', 'Axis Bank'], ['kotak', 'Kotak Mahindra Bank'], ['fail', 'Test Bank (always fails)']];

export function luhn(num) {
  let sum = 0, alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let n = Number(num[i]);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
}

function validatePay(form, method) {
  const e = {};
  if (method === 'upi' && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(form.upi.value.trim())) e.upi = 'Enter a UPI ID like name@okbank.';
  if (method === 'card') {
    const n = form.card.value.replace(/\s/g, '');
    if (!/^\d{13,19}$/.test(n) || !luhn(n)) e.card = 'Check the card number.';
    const m = /^(\d{2})\/(\d{2})$/.exec(form.exp.value.trim());
    if (!m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1], 0, 23, 59) < new Date()) e.exp = 'Enter a future date as MM/YY.';
    if (!/^\d{3,4}$/.test(form.cvv.value.trim())) e.cvv = '3 or 4 digits.';
  }
  if (method === 'netbanking' && !form.bank.value) e.bank = 'Choose your bank.';
  return e;
}

const fieldErr = (name) => html`<p class="field__error" id="e-${name}" hidden></p>`;

export function render() {
  const c = ctxOf();
  if (!c || !c.d.units.length) return noDraft();
  const { d, property, room } = c;
  if (Object.keys(validateGuest(d.guest, room)).length) { location.hash = '#/book/guest'; return html``; }
  const q = quoteDraft();
  const due = d.payMode === 'deposit' ? q.deposit : q.total;
  const m = d.method || 'upi';

  return html`<section class="container page flow">
    ${stepper('pay')}
    <div class="flow__layout">
      <form class="flow__main stack-5" data-pay novalidate>
        <div>${backLink('#/book/review', 'Review')}<div class="row-between" style="margin-top:8px"><h1 class="h-page">Payment</h1><p class="hold small" data-hold>${icon('clock', 'icon-sm')} Held for <strong class="num" data-hold-time>10:00</strong></p></div></div>
        <p class="note">${icon('lock')}<span><strong>This is a simulated checkout.</strong> No money moves. A real launch would hand off to a payment gateway’s secure page here.</span></p>

        <section class="card card--pad stack-4">
          <div class="segmented" role="tablist" aria-label="Payment method">
            ${[['upi', 'UPI', 'phone'], ['card', 'Card', 'card'], ['netbanking', 'Net banking', 'home']].map(([k, l, ic]) => html`<button type="button" role="tab" id="t-${k}" aria-controls="p-${k}" aria-selected="${m === k}" data-method="${k}">${l}</button>`)}
          </div>
          <div id="p-upi" role="tabpanel" aria-labelledby="t-upi" data-pane="upi" ${m === 'upi' ? '' : 'hidden'} class="stack-3">
            <div class="field" data-field="upi"><label class="field__label" for="f-upi">UPI ID</label><input class="input" id="f-upi" name="upi" placeholder="name@okbank" autocomplete="off" aria-describedby="e-upi">${fieldErr('upi')}</div>
            <p class="xsmall muted">Demo: any name@bank works. <code>fail@upi</code> is declined.</p>
          </div>
          <div id="p-card" role="tabpanel" aria-labelledby="t-card" data-pane="card" ${m === 'card' ? '' : 'hidden'} class="stack-3">
            <div class="field" data-field="card"><label class="field__label" for="f-card">Card number</label><input class="input num" id="f-card" name="card" inputmode="numeric" placeholder="1234 5678 9012 3456" autocomplete="off" aria-describedby="e-card">${fieldErr('card')}</div>
            <div class="grid-2" style="grid-template-columns:1fr 1fr">
              <div class="field" data-field="exp"><label class="field__label" for="f-exp">Expiry</label><input class="input num" id="f-exp" name="exp" placeholder="MM/YY" maxlength="5" inputmode="numeric" autocomplete="off" aria-describedby="e-exp">${fieldErr('exp')}</div>
              <div class="field" data-field="cvv"><label class="field__label" for="f-cvv">CVV</label><input class="input num" id="f-cvv" name="cvv" placeholder="123" maxlength="4" inputmode="numeric" autocomplete="off" aria-describedby="e-cvv">${fieldErr('cvv')}</div>
            </div>
            <p class="xsmall muted">Demo: <code>4111 1111 1111 1111</code> works, <code>4000 0000 0000 0002</code> is declined.</p>
          </div>
          <div id="p-netbanking" role="tabpanel" aria-labelledby="t-netbanking" data-pane="netbanking" ${m === 'netbanking' ? '' : 'hidden'} class="stack-3">
            <div class="field" data-field="bank"><label class="field__label" for="f-bank">Your bank</label><select class="input" id="f-bank" name="bank" aria-describedby="e-bank"><option value="">Choose a bank</option>${BANKS.map(([v, l]) => html`<option value="${v}">${l}</option>`)}</select>${fieldErr('bank')}</div>
            <p class="xsmall muted">You’d be sent to your bank’s page to approve. Demo: “Test Bank” fails.</p>
          </div>
        </section>

        <div data-result aria-live="assertive"></div>
        <button class="btn btn--block btn--lg" type="submit" data-pay-btn>${icon('lock', 'icon-sm')} Pay ${inr(due)}</button>
        <p class="xsmall muted" style="text-align:center">${d.rate === 'saver' ? 'Non-refundable rate.' : 'Free cancellation until 48 hours before check-in.'} No booking fee.</p>
      </form>
      <div class="flow__aside">${summary({ property, room, draft: d, q, compact: true })}</div>
    </div>
  </section>`;
}

export function mount(root, { go }) {
  const c = ctxOf();
  const form = $('[data-pay]', root);
  if (!c || !form) return;
  const { d } = c;
  const stop = startHoldTimer(root, go);
  const btn = $('[data-pay-btn]', root);
  const result = $('[data-result]', root);
  const due = () => { const q = quoteDraft(); return d.payMode === 'deposit' ? q.deposit : q.total; };

  const setMethod = (k) => {
    d.method = k; save();
    $$('[data-method]', root).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.method === k)));
    $$('[data-pane]', root).forEach((p) => { p.hidden = p.dataset.pane !== k; });
    result.innerHTML = '';
  };
  $$('[data-method]', root).forEach((b) => b.addEventListener('click', () => setMethod(b.dataset.method)));
  // arrow keys switch tabs
  $('[role=tablist]', root).addEventListener('keydown', (e) => {
    const order = ['upi', 'card', 'netbanking'];
    const i = order.indexOf(d.method || 'upi');
    const n = e.key === 'ArrowRight' ? (i + 1) % 3 : e.key === 'ArrowLeft' ? (i + 2) % 3 : -1;
    if (n >= 0) { setMethod(order[n]); $(`[data-method="${order[n]}"]`, root).focus(); }
  });

  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'card') t.value = t.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim();
    if (t.name === 'exp') { let v = t.value.replace(/\D/g, '').slice(0, 4); if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2); t.value = v; }
    if (t.name === 'cvv') t.value = t.value.replace(/\D/g, '');
    const box = t.closest('.field');
    if (box && box.classList.contains('has-error')) { box.classList.remove('has-error'); $('.field__error', box).hidden = true; }
  });

  const pay = async () => {
    result.innerHTML = '';
    $$('.field', form).forEach((f) => { f.classList.remove('has-error'); const er = $('.field__error', f); if (er) er.hidden = true; });
    const errs = validatePay(form, d.method || 'upi');
    const keys = Object.keys(errs);
    if (keys.length) {
      for (const k of keys) { const box = $(`[data-field="${k}"]`, form); box.classList.add('has-error'); const er = $(`#e-${k}`, box); er.hidden = false; er.innerHTML = String(html`${icon('alert', 'icon-sm')}${errs[k]}`); }
      form[keys[0]].focus();
      return;
    }
    btn.disabled = true; btn.classList.add('is-loading'); btn.textContent = d.method === 'netbanking' ? 'Waiting for your bank' : 'Processing payment';
    const r = await payAndConfirm({ method: d.method || 'upi', cardNumber: form.card.value.replace(/\s/g, ''), upi: form.upi.value.trim(), bank: form.bank.value });
    if (r.ok) { stop(); go(`#/trips/${r.booking.ref}/booked`); return; }
    btn.disabled = false; btn.classList.remove('is-loading'); btn.innerHTML = String(html`${icon('lock', 'icon-sm')} Pay ${inr(due())}`);
    if (r.reason === 'declined') {
      result.innerHTML = String(html`<div class="pay-error card card--pad" tabindex="-1">
        <div class="row" style="align-items:flex-start">${icon('alert', 'icon-lg')}<div class="stack-2"><strong>Payment didn’t go through</strong><p class="small">Your bank declined it. <strong>No money was taken</strong> and your room is still held.</p></div></div>
        <div class="row wrap" style="margin-top:16px"><button type="button" class="btn btn--sm" data-retry>Try again</button><button type="button" class="btn btn--secondary btn--sm" data-other>Use another method</button></div></div>`);
      const box = $('.pay-error', result); popIn(box); box.focus();
    } else {
      const dlg = openDialog(html`<h2>That room was just booked</h2><p class="muted">Another guest finished a moment before you. You haven’t been charged. Your details are saved.</p><div class="row" style="justify-content:flex-end;margin-top:24px"><button class="btn" data-again>Choose another</button></div>`, { label: 'Room taken' });
      dlg.querySelector('[data-again]').addEventListener('click', () => { closeDialog(true); go('#/book/room'); });
    }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); pay(); });
  result.addEventListener('click', (e) => {
    if (e.target.closest('[data-retry]')) pay();
    if (e.target.closest('[data-other]')) { const next = (d.method || 'upi') === 'upi' ? 'card' : 'upi'; setMethod(next); $(`[data-method="${next}"]`, root).focus(); }
  });
  return stop;
}
