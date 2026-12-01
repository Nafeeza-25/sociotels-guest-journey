/**
 * STEP 2 · GUEST DETAILS
 * Only what the property needs: who the lead guest is, how to reach them, and anything to
 * prepare. Fields validate as you leave them; returning guests are pre-filled. Extras are
 * optional, off by default, and suggested only when they match the trip.
 */
import { html, $, $$ } from '../core/html.js';
import { inr, firstName } from '../core/format.js';
import { nightsBetween } from '../core/dates.js';
import { icon } from '../ui/icons.js';
import { stepper, summary, mobileBar, backLink, priceLines } from '../ui/components.js';
import { startHoldTimer } from '../ui/hold.js';
import { openDialog } from '../ui/overlay.js';
import { state, save } from '../store.js';
import { EXTRAS } from '../data/catalog.js';
import { quoteDraft } from '../api.js';
import { ctxOf, noDraft } from './room.js';

export const title = () => 'Guest details';

const PURPOSES = [['', 'Prefer not to say'], ['work', 'Working remotely'], ['social', 'Travelling, meeting people'], ['quiet', 'Slowing down'], ['other', 'Something else']];
const ARRIVAL = ['Not sure yet', 'Before 1 PM', '1 – 5 PM', '5 – 10 PM', 'After 10 PM'];

export function validate(g, room) {
  const e = {};
  if (!g.name || g.name.trim().length < 2) e.name = 'Enter the name on your photo ID.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g.email || '')) e.email = 'Enter an email like name@example.com.';
  const digits = (g.phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 12) e.phone = 'Enter a 10-digit mobile number.';
  if (room.women && g.gender !== 'female') e.gender = 'This dorm is for women. Choose another room type if this isn’t right.';
  return e;
}

function suggestions(d, property) {
  const g = d.guest, nights = nightsBetween(d.checkIn, d.checkOut), out = {};
  if (g.purpose === 'work' && property.extras.includes('desk')) out.desk = 'Good for work';
  if (g.arrival === 'After 10 PM' && property.extras.includes('pickup')) out.pickup = 'Late arrival';
  if (nights >= 7 && property.extras.includes('laundry')) out.laundry = 'Long stay';
  return out;
}

const field = (g, name, label, type, ph, ac, extra = '') => html`<div class="field" data-field="${name}">
  <label class="field__label" for="f-${name}">${label}</label>
  ${name === 'phone' ? html`<div class="input-group"><span class="addon">+91</span><input class="input" id="f-${name}" name="${name}" type="${type}" value="${(g[name] || '').replace(/^\+91\s?/, '')}" placeholder="${ph}" autocomplete="${ac}" inputmode="tel" aria-describedby="e-${name}" required></div>`
  : html`<input class="input" id="f-${name}" name="${name}" type="${type}" value="${g[name] || ''}" placeholder="${ph}" autocomplete="${ac}" aria-describedby="e-${name}" required>`}
  <p class="field__error" id="e-${name}" hidden></p>${extra}</div>`;

export function render() {
  const c = ctxOf();
  if (!c || !c.d.units.length) return noDraft();
  const { d, property, room } = c;
  const g = d.guest;
  const sug = suggestions(d, property);
  const q = quoteDraft();
  const cta = html`<button class="btn btn--block btn--lg" type="submit" form="guest-form">Continue to review</button>`;

  return html`<section class="container page flow">
    ${stepper('guest')}
    <div class="flow__layout">
      <form class="flow__main stack-5" id="guest-form" data-form novalidate>
        <div>${backLink('#/book/room', 'Room')}<div class="row-between" style="margin-top:8px"><h1 class="h-page">Who’s staying?</h1><p class="hold small" data-hold>${icon('clock', 'icon-sm')} Held for <strong class="num" data-hold-time>10:00</strong></p></div></div>
        ${state.profile ? html`<p class="note note--accent">${icon('check')}<span>Welcome back, ${firstName(state.profile.name)}. We’ve filled in your details from last time.</span></p>` : ''}

        <section class="card card--pad stack-4" aria-labelledby="lead-h">
          <h2 id="lead-h" class="section-title" style="margin:0">Lead guest</h2>
          ${field(g, 'name', 'Full name', 'text', 'As on your photo ID', 'name')}
          <div class="grid-2">${field(g, 'email', 'Email', 'email', 'name@example.com', 'email', html`<p class="field__hint">Your confirmation goes here.</p>`)}${field(g, 'phone', 'Mobile', 'tel', '98765 43210', 'tel-national', html`<p class="field__hint">For WhatsApp updates from the house.</p>`)}</div>
          ${room.women ? html`<div class="field" data-field="gender"><span class="field__label">This is a female-only dorm</span>
            <label class="check"><input type="checkbox" name="gender" value="female" ${g.gender === 'female' ? 'checked' : ''} aria-describedby="e-gender"> I’m a woman, or I’m booking for one</label><p class="field__error" id="e-gender" hidden></p></div>` : ''}
        </section>

        <section class="card card--pad stack-4" aria-labelledby="prep-h">
          <h2 id="prep-h" class="section-title" style="margin:0">Help the house prepare <span class="small muted" style="font-weight:400">Optional</span></h2>
          <div class="grid-2">
            <label class="field"><span class="field__label">Arriving around</span><select class="input" name="arrival">${ARRIVAL.map((v) => html`<option ${g.arrival === v ? 'selected' : ''}>${v}</option>`)}</select></label>
            <label class="field"><span class="field__label">Trip is mostly for</span><select class="input" name="purpose">${PURPOSES.map(([v, l]) => html`<option value="${v}" ${g.purpose === v ? 'selected' : ''}>${l}</option>`)}</select></label>
          </div>
          <div data-arrival-note>${arrivalNote(g, property)}</div>
          <label class="field"><span class="field__label">Special requests</span><textarea class="input" name="notes" rows="3" maxlength="400" placeholder="A lower bunk, a quiet room, dietary needs…">${g.notes || ''}</textarea><span class="field__hint">The house will see this. Requests aren’t guaranteed.</span></label>
        </section>

        <details class="card card--pad extras-box" ${Object.values(d.extras).some(Boolean) || Object.keys(sug).length ? 'open' : ''}>
          <summary><span class="section-title" style="margin:0">Extras <span class="small muted" style="font-weight:400">Optional, added only if you choose</span></span>${icon('down', 'icon-sm')}</summary>
          <div class="choices choices--2" style="margin-top:16px">${property.extras.map((id) => { const x = EXTRAS[id]; return html`<label class="choice"><input type="checkbox" data-extra="${id}" ${d.extras[id] ? 'checked' : ''}><span class="choice__mark"></span>
            <span class="choice__body"><span class="choice__title">${x.name}</span><span class="choice__desc">${x.note}</span>${sug[id] ? html`<span class="tag tag--accent" style="justify-self:start;margin-top:4px">${sug[id]}</span>` : ''}</span><span class="choice__aside">${inr(x.price)}</span></label>`; })}</div>
        </details>

        <div class="only-desktop-flow">${cta}</div>
      </form>
      <div class="flow__aside" data-summary>${summary({ property, room, draft: d, q, compact: true })}</div>
    </div>
    ${mobileBar(q, cta)}
  </section>`;
}

function arrivalNote(g, p) {
  if (g.arrival === 'After 10 PM') return html`<p class="note">${icon('info')}<span>Late arrivals are fine; your keycard will be at the desk.${p.extras.includes('pickup') ? ' A pickup is available under Extras.' : ''}</span></p>`;
  if (g.arrival === 'Before 1 PM') return html`<p class="note">${icon('info')}<span>Check-in is from ${p.checkIn}. You can leave bags anytime; we’ll message you when your bed is ready.</span></p>`;
  return '';
}

export function mount(root, { go }) {
  const c = ctxOf();
  if (!c || !c.d.units.length) return;
  const { d, property, room } = c;
  const form = $('[data-form]', root);
  const stop = startHoldTimer(root, go);
  const value = (name) => (name === 'phone' ? '+91 ' + form.phone.value.trim() : name === 'gender' ? (form.gender && form.gender.checked ? 'female' : '') : form[name].value);

  const showError = (name, msg) => {
    const box = $(`[data-field="${name}"]`, form);
    if (!box) return;
    const err = $(`#e-${name}`, box);
    box.classList.toggle('has-error', !!msg);
    box.classList.toggle('is-valid', !msg && !!value(name).trim && !!String(value(name)).trim());
    err.hidden = !msg;
    err.innerHTML = msg ? String(html`${icon('alert', 'icon-sm')}${msg}`) : '';
    const input = box.querySelector('input');
    if (input) input.setAttribute('aria-invalid', String(!!msg));
  };
  const refreshSummary = () => { $('[data-summary]', root).innerHTML = String(summary({ property, room, draft: d, q: quoteDraft(), compact: true })); const m = $('.mbar__price strong', root); if (m) m.textContent = inr(quoteDraft().total); };

  // save as you type; validate when you leave a field (or as you fix an error)
  form.addEventListener('input', (e) => {
    const n = e.target.name;
    if (['name', 'email', 'phone', 'notes'].includes(n)) {
      d.guest[n] = value(n); save();
      if ($(`[data-field="${n}"]`, form)?.classList.contains('has-error')) showError(n, validate(d.guest, room)[n]);
    }
  });
  form.addEventListener('focusout', (e) => {
    const n = e.target.name;
    if (['name', 'email', 'phone'].includes(n) && e.target.value.trim()) showError(n, validate(d.guest, room)[n]);
  });
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'gender') { d.guest.gender = value('gender'); save(); showError('gender', ''); }
    if (t.name === 'arrival' || t.name === 'purpose') {
      d.guest[t.name] = t.value; save();
      if (t.name === 'arrival') $('[data-arrival-note]', root).innerHTML = String(arrivalNote(d.guest, property));
      // refresh the "suggested" tags on extras to match the new answers
      const sug = suggestions(d, property);
      $$('[data-extra]', form).forEach((cb) => {
        const body = cb.closest('.choice').querySelector('.choice__body');
        const tag = body.querySelector('.tag');
        if (sug[cb.dataset.extra] && !tag) body.insertAdjacentHTML('beforeend', String(html`<span class="tag tag--accent" style="justify-self:start;margin-top:4px">${sug[cb.dataset.extra]}</span>`));
        else if (!sug[cb.dataset.extra] && tag) tag.outerHTML = '';
      });
      if (Object.keys(sug).length) $('.extras-box', root).open = true;
    }
    if (t.matches('[data-extra]')) { d.extras[t.dataset.extra] = t.checked; save(); refreshSummary(); }
  });
  root.addEventListener('click', (e) => { if (e.target.closest('[data-price-details]')) openDialog(html`<h2>Price details</h2>${priceLines(quoteDraft())}`, { label: 'Price details' }); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ['name', 'email', 'phone'].forEach((n) => { d.guest[n] = value(n); });
    if (room.women) d.guest.gender = value('gender');
    const errs = validate(d.guest, room);
    ['name', 'email', 'phone', 'gender'].forEach((n) => showError(n, errs[n]));
    const first = Object.keys(errs)[0];
    if (first) { const el = form[first]; (el.length ? el[0] : el).focus(); return; }
    save();
    go('#/book/review');
  });
  return stop;
}
