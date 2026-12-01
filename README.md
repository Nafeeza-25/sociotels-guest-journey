# Sociotels: Digital Guest Journey (Prototype v3)

Practical assessment for the **Sociotels Product & Technology Fellowship**
**Candidate:** Nafeeza Zakir · **Assignment:** Design a Digital Guest Journey for Sociotels

A working prototype of the whole guest journey: **search → results → property → room → guest details → review → payment (simulated) → confirmation → message the house → extend → feedback**, plus a host console showing the same data from the owner's side.

> **Demo data.** *Natura Backpackers Community Hostel* is Sociotels' real first property, used by name only. The other five properties, and all prices, availability, reviews, events, payments and replies, are invented and simulated. Photos are representative stock photos (Unsplash), not photos of the real properties. Payments are simulated, and booking data stays in this browser. The page requests map tiles from OpenStreetMap and fonts from Google Fonts.

## Who it is for

> A solo traveller in India, often working remotely, whose short trip might turn into a longer stay.

## How to run

The app uses JavaScript modules, so it must be served over HTTP (double-clicking `index.html` won't work). No install and no build step.

```bash
npm start                      # http://localhost:8080  (Node built-in server; no install or build step)
# optional Python alternative: python tools/serve.py
# if port 8080 is occupied: npm start -- 8081
```

It's a static folder, so it deploys as-is to GitHub Pages, Netlify, Vercel or Cloudflare Pages.
The **Demo guide** button (top right) lists the walkthrough, test codes and a reset.

## Assessment files

The PDFs in `docs/` are rebuilt for the current prototype. The Markdown and HTML files are their editable sources.

| Task | Deliverable |
|---|---|
| A — Research and problem | [Research PDF](docs/01-problem-statement-and-research.pdf) · [editable source](docs/01-problem-statement-and-research.md) |
| B — Guest journey | [Journey map PDF](docs/02-user-journey-map.pdf) · [editable map](docs/journey-map.html) |
| C — UI/UX | [Live prototype screen captures PDF](docs/04-ui-ux-designs.pdf) |
| D — Functional prototype | Run locally using the instructions above; all property, availability and payment data are simulated |
| E/F — Technical approach and scale | [Technical PDF](docs/03-technical-note.pdf) · [editable source](docs/03-technical-note.md) |
| Final presentation | [Presentation PDF](docs/05-final-presentation.pdf) |

The UI/UX PDF uses screenshots captured from the running prototype at a phone-width viewport. The source code is on [GitHub](https://github.com/Nafeeza-25/sociotels-guest-journey), and the live prototype is on [GitHub Pages](https://nafeeza-25.github.io/sociotels-guest-journey/).

## The booking flow

| # | Step | What it does |
|---|---|---|
| 1 | **Search** | Where (or describe your trip), dates on a range calendar, adults / children / rooms |
| 2 | **Results** | Ranked by fit, filters, sort, compare, all-in nightly price **and** stay total |
| 3 | **Property** | Gallery + lightbox, rooms, amenities, policies, reviews, map and nearby places |
| 4 | **Room** | Exact bed or room, who sleeps where (occupancy limits), meal plan, cancellation option |
| 5 | **Guest details** | Lead guest, contact, requests, optional extras, inline validation |
| 6 | **Review** | Full price breakdown, voucher, pay-now or 30% deposit, dated cancellation terms |
| 7 | **Payment** | UPI, card or net banking (mock) with a processing state and an error and retry state |
| 8 | **Confirmation** | Booking ID, full summary, receipt, calendar file, share, manage |

A progress stepper, a sticky price summary (a bottom bar on phones) and a 10-minute hold timer run through the room-to-payment flow. Completed steps are links, and going back keeps everything the guest entered.

The eight-stage guest journey includes three discovery screens before checkout; the in-flow stepper covers the remaining five phases: Room, Guest details, Review, Payment and Confirmed.

## Design system

- **Direction:** quiet and photo-led. Photography carries the colour; the interface is warm white, ink and one accent (deep shutter green `#1E5B4B`). Hairline borders instead of shadows (shadows only on floating layers).
- **Tokens** (`src/styles/tokens.css`): colour, type (Instrument Serif for headings, Instrument Sans for UI), a 4-point spacing scale, radii (10 / 16 / 20), motion durations (150 / 220 / 320 ms).
- **Components** (`src/styles/components.css`): buttons, inputs, choice cards, counters, chips, tabs, stepper, popovers, dialogs and bottom sheets, toasts, skeletons, empty states.
- **Accessibility:** visible focus rings, keyboard navigation (calendar arrow keys, combobox, tabs, dialogs with focus trap and Esc), labelled controls and errors, `aria-live` for results and totals, contrast-checked colours, `prefers-reduced-motion` honoured.

## Motion

Library: **Motion** (motion.dev, the library formerly called Framer Motion; MIT licence), stored in `vendor/motion.js`. The app is plain JavaScript, so it uses Motion's framework-free `animate()` API for reveals, popovers, toasts, dialogs and price count-ups. Page changes and the card-to-detail photo morph use the browser's **View Transitions API**. All durations are 150–350 ms, and everything switches off under reduced-motion settings (`src/ui/motion.js`).

## Photos

43 photos from **Unsplash** (free licence, no Unsplash+), downloaded into `assets/photos/` as AVIF (480 / 960 / 1600 px) with WebP fallbacks (480 / 960 px), all cropped to 3:2, served with `srcset`/`sizes`, lazy-loaded, with width/height set and a 0.8 KB blurred placeholder. Credits are in [ATTRIBUTIONS.md](ATTRIBUTIONS.md); `tools/photos.tsv` + `tools/fetch-photos.sh` rebuild the set. Reviewers appear as initials, never stock avatars. **Replace these with each property's own photos before any real launch.**

## Code structure

```
index.html            entry page
src/main.js           app shell, hash router, view transitions, skeleton loading
src/store.js          app state (one object in localStorage) + demo seed, re-anchored to today
src/api.js            centralized demo-data operations; intended boundary for future backend endpoints
src/core/             dates, formatting, safe HTML templating (auto-escapes), storage
src/data/             catalog.js (properties, rooms, policies), photos.js (manifest)
src/domain/           pure business logic, no DOM, unit tested
  inventory · pricing (tiers, rate and meal plans) · occupancy · bookings · intent · fit · community · assistant · units
src/ui/               icons, photo, motion, overlay, search bar + calendar, shared components, hold timer
src/pages/            home · stays · property · room · guest · review · pay · booked · trips · trip · host
src/styles/           tokens.css · components.css · pages.css
tests/                18 domain unit tests (npm test)
vendor/               Motion library + licence
tools/                no-cache Node/Python servers, PDF rebuild script and photo utilities
```

## Tests

```bash
npm test                  # 18 domain tests; no project dependencies
```

## Assumptions and limitations

- Availability for other guests is generated from a seed; bookings you make really block beds (stored in your browser).
- The demo calculator applies 5% as an illustrative tax assumption. PIB states that eligible accommodation valued at or below ₹7,500 per unit per day is taxed at 5%, effective 22 Sep 2025 ([official PIB release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2167151&lang=2&reg=48)). The prototype does not determine tax eligibility for a property; configure and confirm its treatment before launch. Long-stay discounts (8% weekly, 20% monthly), the non-refundable discount (10%), breakfast price and 48-hour cancellation window are also placeholders.
- Payments, emails, WhatsApp, channel sync and staff replies are simulated; the house assistant is rule-based.
- Map and fonts load from OpenStreetMap and Google Fonts; everything else works offline.
- The complete mock booking path was browser-tested through confirmation, including a declined UPI attempt and a successful retry. Layout checks covered desktop, 393 px phone and 768 px tablet widths; the main routes had no page-level horizontal overflow. A follow-up desktop check found no overflow or console errors, and the page transition settled cleanly. The engine has 18 unit tests. There are no automated browser tests or screen-reader audit yet. The host calendar and property tabs scroll within their own containers on narrow screens.

---

## AI tools used and extent of AI assistance (disclosure)

| Tool | What I used it for |
|---|---|
| **Claude Code** | Helped create and refine the app's first code and UI drafts, tests, and assessment text. |
| **OpenAI Codex** | Helped refine the prototype, implement motion and transitions, update project documentation, and prepare the source repository. |
| **Google Antigravity** | Helped review the interface and guest journey in a browser. |
| **Grok and Consensus** | Helped generate research leads and draft synthesis; cited sources were used to support research claims. |

**Extent:** Substantial. AI tools wrote much of the first-draft code, UI and research text.

**What I did myself:** I chose the calmer, photo-led design direction and made total-price transparency a core product decision. I chose the booking flow and features, added occupancy, meal-plan and rate-plan rules, tested the booking journey in the browser at desktop and 393 px phone widths, ran the 18 domain tests, and reviewed and revised AI-generated work.

**What I can explain:** The eight-step booking flow, total-price calculation, and the product decisions described above.
