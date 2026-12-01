/**
 * FAQ: categorized answers for booking, work setup, dorm etiquette, and long stays.
 */
import { html } from '../core/html.js';
import { icon } from '../ui/icons.js';

export const title = () => 'Frequently asked questions';

const SECTIONS = [
  {
    heading: 'Booking & Payments',
    items: [
      ['Can I choose my exact bunk or room?', 'Yes. On the Room & Bed step you see the live layout of the dorm (upper or lower bunk) or private rooms and pick the exact unit you want.'],
      ['How does the 10-minute hold work?', 'Once you select your beds and move to Guest Details, those units are held for 10 minutes so nobody else can book them while you finish checkout.'],
      ['Can I pay a partial deposit instead of the full amount?', 'Yes. On the Review step you can choose either full payment now or a 30% deposit with the balance due at check-in.'],
      ['What is the cancellation policy?', 'Flexible bookings can be cancelled free of charge until 48 hours before check-in (after that, the first night is charged). Non-refundable Saver bookings are 10% cheaper and cannot be refunded.'],
    ],
  },
  {
    heading: 'Work Setup & Extended Stays',
    items: [
      ['Are Wi-Fi speeds and power backup listed accurately?', 'Every property lists its tested Wi-Fi speed (Mbps), number of dedicated desks, quiet hours, and whether power backup is available.'],
      ['How do weekly and monthly discounts apply?', 'Discounts apply automatically as soon as your stay length qualifies: 8% off room charges for 7+ nights and 20% off for 28+ nights.'],
      ['Can I extend my stay after checking in?', 'Yes. Open your booking in Trips → Extend. The system checks your current bed first; if it is booked later, it offers the longest contiguous stay or a seamless bed switch.'],
    ],
  },
  {
    heading: 'Dorm Etiquette & Safety',
    items: [
      ['Are there female-only dorms?', 'Yes. Properties with female-only dorms enforce women-only occupancy at booking time and note floor/keycard security details on the property page.'],
      ['What ID do I need for check-in?', 'All guests must be 18+ (for dorms) and carry a valid government photo ID (Aadhaar, Passport, or Driving Licence). You can pre-verify ID details in your Trips dashboard.'],
      ['What are the quiet hours?', 'Most houses observe quiet hours between 11:00 PM and 7:00 AM (listed per property) so both early risers and remote workers can rest.'],
    ],
  },
];

export const render = () => html`<section class="container page stack-6" style="max-width:820px">
  <header class="stack-2">
    <h1 class="h-page">Frequently asked questions</h1>
    <p class="muted">Clear answers on bed selection, remote work setup, extensions, and house rules.</p>
  </header>

  ${SECTIONS.map((sec) => html`<section class="stack-3">
    <h2 class="section-title" style="margin:0">${sec.heading}</h2>
    <div class="stack-2">
      ${sec.items.map(([q, a]) => html`<details class="card card--pad">
        <summary class="strong" style="cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:12px">
          <span>${q}</span>
          ${icon('down', 'icon-sm')}
        </summary>
        <p class="small muted" style="margin-top:10px">${a}</p>
      </details>`)}
    </div>
  </section>`)}

  <div class="card card--pad row-between" style="flex-wrap:wrap;gap:12px">
    <div>
      <strong>Still have a question?</strong>
      <p class="small muted">Reach our house team directly via WhatsApp or email.</p>
    </div>
    <a class="btn btn--secondary btn--sm" href="#/contact">Contact us</a>
  </div>
</section>`;
