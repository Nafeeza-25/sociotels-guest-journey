# Sociotels: Digital Guest Journey (Prototype v3)

Practical assessment for the **Sociotels Product & Technology Fellowship**
**Candidate:** Nafeeza Zakir · **Assignment:** Design a Digital Guest Journey for Sociotels

A working prototype of the whole guest journey: **search → results → property → room → guest details → review → payment (simulated) → confirmation → message the house → extend → feedback**, plus a host console showing the same data from the owner's side.

> **Demo data.** *Natura Backpackers Community Hostel* is Sociotels' real first property, used by name only. The other five properties, and all prices, availability, reviews, events, payments and replies, are invented and simulated. Photos are representative stock photos (Unsplash), not photos of the real properties. No real payment is taken and nothing leaves the browser.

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

The UI/UX PDF uses screenshots captured from the running prototype at a phone-width viewport. The original older captures remain in `docs/screens/`; current captures are in `docs/screens/current/`. The source code is available on [GitHub](https://github.com/Nafeeza-25/sociotels-guest-journey). There is no live deployment link yet.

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

A progress stepper, a sticky summary (a bottom bar on phones) and a 10-minute hold timer run through steps 4–7. Completed steps are links, and going back keeps everything the guest entered.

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
src/api.js            the ONLY place that changes data; each function maps to a backend endpoint
src/core/             dates, formatting, safe HTML templating (auto-escapes), storage
src/data/             catalog.js (properties, rooms, policies), photos.js (manifest)
src/domain/           pure business logic, no DOM, unit tested
  inventory · pricing (tiers, rate and meal plans) · occupancy · bookings · intent · fit · community · assistant · units
src/ui/               icons, photo, motion, overlay, search bar + calendar, shared components, hold timer
src/pages/            home · stays · property · room · guest · review · pay · booked · trips · trip · host
src/styles/           tokens.css · components.css · pages.css
tests/                17 domain unit tests (npm test)
vendor/               Motion library + licence
tools/                no-cache Node/Python servers, PDF rebuild script and photo utilities
legacy-v1/            the first prototype, kept for reference
```

## Tests

```bash
npm test                  # 17 domain tests; no project dependencies
```

## Assumptions and limitations

- Availability for other guests is generated from a seed; bookings you make really block beds (stored in your browser).
- GST (12%), long-stay discounts (8% weekly, 20% monthly), the non-refundable discount (10%), breakfast price and the 48-hour cancellation window are placeholders a property would configure.
- Payments, emails, WhatsApp, channel sync and staff replies are simulated; the house assistant is rule-based.
- Map and fonts load from OpenStreetMap and Google Fonts; everything else works offline.
- The complete mock booking path was browser-tested through confirmation, including a declined UPI attempt and a successful retry. Layout checks covered desktop, 393 px phone and 768 px tablet widths; the main routes had no page-level horizontal overflow. A follow-up desktop check found no overflow or console errors, and the page transition settled cleanly. The engine has 17 unit tests. There are no automated browser tests or screen-reader audit yet. The host calendar and property tabs scroll within their own containers on narrow screens.

---

## AI tools used and extent of AI assistance (disclosure)

| Item | Disclosure |
|---|---|
| **Claude** | Explored the guest journey and product requirements, compared design and implementation approaches, and supported research and drafting. |
| **Antigravity** | Helped explore and shape the visual interface and interaction ideas through rapid prototyping and review. |
| **Codex** | Worked with the project files to implement and refine features, investigate issues, update project documentation, and prepare the repository for GitHub. |
| **My role** | Set the assessment goals and product direction, chose which ideas to keep, reviewed and integrated the work, and ran the project and its checks. The experience, decisions and final sign-off are mine. |
| **Extent** | AI tools contributed substantially across research, design exploration and implementation. I reviewed the output and made the product choices; I am continuing to build my understanding of the code so I can explain the implementation clearly. |

### My contribution

I redesigned the front end as a calmer, photo-led booking experience and made total-price transparency a core product decision. I added occupancy rules, meal plans and flexible or non-refundable rate choices to the existing availability, pricing, extension and messaging logic. I tested the booking flow in the browser at desktop and phone widths, ran the 17 domain tests, and fixed issues found during that review. AI tools contributed substantially to early code, design and research drafts; I reviewed and selected the direction and changes for this prototype. I am continuing to study the implementation so I can distinguish the changes I made and verified from parts I have not yet reviewed in depth.
