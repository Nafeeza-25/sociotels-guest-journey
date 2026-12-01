/**
 * CONTACT: Direct WhatsApp concierge, property locations, and quick enquiry form.
 */
import { html, $ } from '../core/html.js';
import { PROPERTIES, WHATSAPP } from '../data/catalog.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/overlay.js';

export const title = () => 'Contact & Support';

export const render = () => html`<section class="container page stack-6" style="max-width:860px">
  <header class="stack-2">
    <h1 class="h-page">Contact Sociotels</h1>
    <p class="muted">Have a question about a group stay, long-stay work setup, or arrival? Reach us directly.</p>
  </header>

  <div class="split">
    <section class="card card--pad stack-4">
      <h2 class="section-title" style="margin:0">Send a quick message</h2>
      <form data-contact-form class="stack-3">
        <div class="field">
          <label class="label" for="c-name">Your name</label>
          <input class="input" id="c-name" name="name" required placeholder="e.g. Priya Sharma">
        </div>
        <div class="field">
          <label class="label" for="c-email">Email</label>
          <input class="input" id="c-email" name="email" type="email" required placeholder="you@example.com">
        </div>
        <div class="field">
          <label class="label" for="c-msg">Message</label>
          <textarea class="input" id="c-msg" name="message" rows="4" required placeholder="Dates, property, or question..."></textarea>
        </div>
        <button class="btn" type="submit">${icon('send', 'icon-sm')} Send message (demo)</button>
      </form>
    </section>

    <aside class="stack-4">
      <div class="card card--pad stack-3">
        <h2 class="section-title" style="margin:0">Direct concierge</h2>
        <p class="small muted">Fastest for arrival updates, early check-in, or checking work-desk availability.</p>
        <a class="btn btn--secondary" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hi Sociotels! I have a question about a stay.')}" target="_blank" rel="noopener">
          ${icon('whatsapp', 'icon-sm')} Chat on WhatsApp
        </a>
        <p class="xsmall muted">Email: hello@sociotels.example (demo)</p>
      </div>

      <div class="card card--pad stack-3">
        <h2 class="section-title" style="margin:0">Our houses</h2>
        <ul class="stack-2 small">
          ${PROPERTIES.map((p) => html`<li>
            <strong><a href="#/stay/${p.id}">${p.name}</a></strong>
            <div class="xsmall muted">${p.area}, ${p.city} (${p.region})</div>
          </li>`)}
        </ul>
      </div>
    </aside>
  </div>
</section>`;

export function mount(root) {
  const form = $('[data-contact-form]', root);
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    form.reset();
    toast('Message received (simulated). Our house team replies within 15 minutes.');
  });
}
