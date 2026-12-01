/**
 * POLICIES: House rules, cancellation terms, and privacy/demo notice.
 */
import { html } from '../core/html.js';

export const title = () => 'Policies & House Rules';

export const render = () => html`<section class="container page stack-6" style="max-width:820px">
  <header class="stack-2">
    <h1 class="h-page">Policies &amp; house rules</h1>
    <p class="muted">Standard terms across Sociotels community properties.</p>
  </header>

  <section class="card card--pad stack-3">
    <h2 class="section-title" style="margin:0">House rules</h2>
    <ul class="stack-2 small">
      <li><strong>Age requirement:</strong> Dormitory beds are strictly 18+. Guests under 18 may stay in private rooms only when accompanied by an adult.</li>
      <li><strong>Photo ID:</strong> A valid government-issued photo ID (Passport, Aadhaar, or Driving Licence) is required at or before check-in.</li>
      <li><strong>Quiet hours:</strong> Respected from 11:00 PM to 7:00 AM (property-specific hours are shown on each listing).</li>
      <li><strong>Visitors:</strong> Non-resident visitors are welcome in common areas during daytime hours with front-desk sign-in, and are not permitted in dormitories.</li>
    </ul>
  </section>

  <section class="card card--pad stack-3">
    <h2 class="section-title" style="margin:0">Cancellation &amp; refunds</h2>
    <ul class="stack-2 small">
      <li><strong>Flexible rate:</strong> Free cancellation up to 48 hours before check-in (1:00 PM on arrival day). Within 48 hours, the first night is non-refundable.</li>
      <li><strong>Saver rate:</strong> 10% lower nightly rate; non-refundable and dates cannot be modified after confirmation.</li>
      <li><strong>Deposits:</strong> When paying a 30% deposit online, the remaining 70% is settled at check-in.</li>
    </ul>
  </section>

  <section class="card card--pad stack-3">
    <h2 class="section-title" style="margin:0">Privacy &amp; prototype data notice</h2>
    <p class="small muted">This prototype stores your demo bookings, checklist progress, RSVPs, and messages locally in your browser’s <code>localStorage</code>. No real payment is processed and no personal data is transmitted to external servers.</p>
  </section>
</section>`;
