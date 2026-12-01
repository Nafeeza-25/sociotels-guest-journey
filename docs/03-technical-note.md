# Tasks E & F: Technical Note and Future Scalability

**Assignment:** Design a Digital Guest Journey for Sociotels  |  **Candidate:** Nafeeza Zakir

---

## 1. What was built vs. what is proposed

### Current prototype (v3)

The implementation is a no-build, plain HTML/CSS/JavaScript app. The current eight-step booking path is **search → results → property → room → guest details → review → payment → confirmation**. The guest can select an exact bed or room, assign guests subject to occupancy limits, choose a meal plan and flexible or non-refundable rate, review dated cancellation terms and an itemised total, then simulate UPI, card or net-banking payment including decline and retry. A stepper and sticky summary persist across steps; returning to earlier steps retains entered values. Existing availability, pricing, extension and messaging logic is reused, with occupancy, rate-plan and meal-plan rules added.

Prices are all-in with taxes, show a ₹0 booking-fee line, and optional extras start off. Scarcity copy appears only when supported by availability. The visual system is warm white, ink and deep green, with Instrument Serif headings and Instrument Sans UI; shared tokens live in `src/styles/tokens.css`. Motion uses the framework-free Motion library; page and photo transitions use the browser View Transitions API and respect reduced motion.

The 43 licensed Unsplash photos in `assets/photos/` are representative stock imagery, not photos of the real properties. Two images with hotel signage were removed. Reviewer identities are initials. See `ATTRIBUTIONS.md`; replace stock images with property-owned photos before a real launch. The app states that imagery is representative.

Hand verification covered desktop and phone-width booking, with no console errors; the 17 engine unit tests pass. Visible, un-throttled transition rendering was not verified, and no screen-reader audit or automated browser tests were run. The local server is `python tools/serve.py` and sets no-cache headers. Demo Guide contains the walkthrough, test payment details and reset control. Payments, emails and channel sync remain simulated; map and fonts need internet.

| | Prototype (submitted) | Proposed production system |
|---|---|---|
| Frontend | Plain HTML, CSS and JavaScript, no build step; run with `python tools/serve.py` or another static server | Next.js (React, TypeScript) with Tailwind, installable as a PWA |
| Backend | None. `src/store.js` and `src/api.js` simulate the engine in the browser | API-first backend: **Laravel with a currently supported PHP release**, matching Sociotels' stated PHP preference |
| Data | Demo catalog in `src/data/catalog.js`, state in browser storage | Managed MySQL or PostgreSQL, Redis for short-lived holds and jobs, object storage for photos |
| Payments | Simulated checkout (no money, no card data) | Hosted gateway (Razorpay / Cashfree) with webhooks |
| Channels | "Sync now" mock | AxisRooms channel-manager integration |

I chose a zero-build prototype deliberately: it is easy for reviewers to run and keeps attention on the journey. Engine logic is separated into `src/domain/` modules (including inventory, pricing, occupancy, bookings and extensions) and maps to backend services.

## 2. Proposed technology stack

| Layer | Choice | Why |
|---|---|---|
| Web app | Next.js + TypeScript + Tailwind | SEO for property pages, fast mobile experience, one codebase for guest and host UI |
| API | Laravel (REST + JSON, OpenAPI documented), on a supported PHP version selected at implementation | Preferred by Sociotels, mature ecosystem (queues, scheduler, auth, validation), plentiful hosting and developers in India |
| Database | Managed MySQL or PostgreSQL | Relational data with transactions and constraints |
| Cache / queue | Redis | Seat holds, rate limiting, background jobs |
| Files | S3-compatible storage + CDN | Property photos, receipts |
| Messaging | WhatsApp Business Cloud API + email (SES) | Guests already use WhatsApp; confirmations and reminders |
| Observability | Sentry + uptime checks + structured logs | Find booking failures quickly |
| Hosting | One cloud region in India (Mumbai) with managed DB | Latency and data-residency friendliness |

**Frontend requirements:** responsive mobile-first screens, accessible forms, URL-driven search state, optimistic UI only for non-critical actions (never for payment).
**Backend requirements:** authentication (email OTP / phone OTP), property and inventory management, quote and booking APIs, payment and webhook handling, messaging, reviews, admin and host roles, audit log.

## 3. Database design (core tables)

```
organisations(id, name)
properties(id, org_id, name, city, tz, tax_rules_json, checkin_time, checkout_time, policies_json)
room_types(id, property_id, name, kind[dorm|private], gender_rule, capacity, base_price, amenities_json)
units(id, room_type_id, label, position[upper|lower|null], active)        -- one row per bed / private room
rate_plans(id, room_type_id, kind[nightly|weekly|monthly], discount_pct, min_nights, valid_from, valid_to)
guests(id, name, email, phone, gender, id_verified_at)
bookings(id, ref, guest_id, property_id, status, checkin, checkout, total, paid, voucher_id, partner_id, source)
booking_units(id, booking_id, unit_id, from_date, to_date)               -- supports bed switches within a stay
unit_nights(unit_id, night, booking_id, PRIMARY KEY(unit_id, night))     -- the anti-double-booking guard
holds(id, unit_ids, session_id, expires_at)
payments(id, booking_id, gateway_order_id, gateway_payment_id, amount, status, raw_webhook_json)
extras(id, property_id, name, price, per) / booking_extras(booking_id, extra_id, qty)
vouchers(id, code, type, value, partner_id, expires_at, uses_left)
partners(id, name, referral_code, commission_pct)
messages(id, booking_id, sender, body, channel, created_at)
reviews(id, booking_id, ratings_json, text, published_at)
channel_mappings(id, property_id, channel, external_room_id, room_type_id)
audit_log(id, actor, action, entity, entity_id, at)
```

## 4. How property and room availability is managed

1. **The unit is the source of truth.** Every bed and private room is a row in `units`. A stay reserves every night in `unit_nights`.
2. **Database-level guard.** `unit_nights` has a primary key on `(unit_id, night)`. If two people try to reserve the same bed-night, the second insert fails inside the transaction, so a double booking is impossible even under a race. (On PostgreSQL an exclusion constraint on a date range does the same.)
3. **Search** counts free units per room type for the requested range (units minus reserved nights minus active holds) and caches the result for a short time.
4. **Seat hold.** When the guest continues to details, the chosen units get a 10-minute `hold` in Redis and the database. The prototype shows this countdown. A scheduled job releases expired holds.
5. **Final check at payment.** The booking transaction re-validates availability and converts holds into `unit_nights`; if a unit was lost, the guest is told before being charged (the prototype demonstrates this path).
6. **Extensions** run the same check on the *same unit first*, then offer the longest possible stay, then an alternative unit (bed switch), exactly as the Extend tab does.

## 5. How payment gateway integration would work

1. Browser asks the API to create an order. **The server recalculates the price** (never trusts an amount from the browser) and creates a gateway order.
2. The guest pays on the gateway's hosted checkout (UPI, cards, netbanking). Card data never touches Sociotels servers, which keeps PCI scope minimal.
3. The gateway calls our **webhook**. We verify the signature, make the handler idempotent (same event twice has no extra effect), mark the payment captured and confirm the booking.
4. The browser return URL only shows the status; the webhook is the source of truth. If the webhook is delayed, the page polls the booking status.
5. Failures (declined, timeout, abandoned) keep the hold until it expires and show a retry (the prototype shows a declined-card message). Refunds use the gateway API and a refund row. A daily reconciliation job compares gateway settlements with `payments`.
6. Pay-30%-now and pay-at-property modes are supported by recording `paid` and `total` separately, as the prototype does.

## 6. Supporting multiple properties

- Everything hangs off `property_id`; staff roles are scoped per property (owner, manager, front desk).
- Per-property settings: tax rules, policies, check-in/out times, extras, rate plans, languages.
- A property onboarding wizard (details, photos, room types, beds, pricing) that creates units from counts.
- Search by city and filters is served from the database with indexes; at larger scale from Meilisearch or Elasticsearch.
- Partner programme: referral codes and vouchers are first-class tables so commissions can be reported per partner and per property.

## 7. Integrations

- **AxisRooms (channel manager):** two-way sync of inventory, rates and reservations. A booking on any channel writes to `unit_nights` and publishes an availability update. Mapping table `channel_mappings` ties our room types to channel rooms. Access needs partner credentials and a commercial agreement, so I would first test against a sandbox or manual import/export.
- **WhatsApp Business API:** confirmations, pre-arrival check-in reminders, and chat handover to staff.
- **Email / SMS OTP**, **calendar (.ics)**, **Google Maps** for location.

## 8. What I can build independently vs. what needs support

| Area | Independently | Needs external help |
|---|---|---|
| Product design, UX, journey, wireframes, Figma/Canva | Yes | |
| Guest web frontend (React / Next.js), responsive UI | Yes | Design review by Sociotels |
| Prototype logic: search, availability, pricing, chat, extension | Yes (built here) | |
| REST API design and OpenAPI contract | Yes | |
| Backend implementation (Laravel/PHP or Node) and database | Core CRUD and booking flow with guidance; I would need mentoring on production Laravel patterns | Senior review of concurrency, security and migrations |
| Payment gateway (test mode) | Yes, using gateway docs and test keys | Live account, KYC, business verification, settlement setup |
| AxisRooms and OTA integration | Build the adapter against documentation | Partner credentials, commercial agreement, vendor support |
| WhatsApp Business API | Template design and flows | Meta business verification and number approval |
| Mobile app | PWA first; React Native/Flutter screens | App-store accounts, push notification setup, release process |
| Security, hosting, backups, monitoring | Basics | DevOps / security review, privacy policy and legal (DPDP Act, GST invoicing) |

---

# Task F: Future Scalability

## 9. Growing from 1 to 100 properties

**Sizing check.** 100 properties × about 40 sellable units × 365 nights is roughly 1.5 million `unit_nights` rows per year. That is small for MySQL or PostgreSQL, so **scale is an operations and product challenge before it is a database challenge.** A modular monolith on managed services carries this comfortably.

| Stage | Properties | What changes |
|---|---|---|
| 1. Prove | 1 – 3 | Natura live on the direct booking engine; manual onboarding; AxisRooms sync tested; WhatsApp flows; track repeat enquiries and conversion |
| 2. Standardise | 4 – 20 | Self-serve onboarding wizard and bulk import; property quality checklist and scorecard; central support inbox; host dashboard with MIS (occupancy, revenue, commissions); staging/production pipeline with automated tests |
| 3. Scale | 20 – 100 | Read replicas and search engine; background job workers; cache for availability and search; multi-city SEO pages; role-based access, audit log, partner and affiliate payouts; observability and alerting; city-level pricing rules and seasonal rates |

**Reliability practices:** idempotent webhooks, queue retries, daily backups with restore tests, error monitoring, and load tests based on observed traffic and peak contention. The database uniqueness constraint is the final guard against two confirmed bookings for the same unit-night; the production service-level target should be set after traffic and recovery expectations are agreed.

## 10. Three features I would prioritise in the next 12 months

1. **Two-way channel-manager sync (AxisRooms) and a unified host calendar.** It protects owners from double bookings and opens OTA reach while the direct channel grows. It is the trust foundation for onboarding more properties.
2. **WhatsApp-first guest experience.** Booking confirmations, pre-arrival check-in, "extend my stay" and support inside WhatsApp, with handover to staff. Guests and Sociotels already use WhatsApp for enquiries, so this raises conversion and removes repeated manual replies.
3. **Extended-stay and community layer.** Monthly plans with pro-rated invoicing, co-working passes, event RSVPs and a referral/voucher programme for partners. It deepens loyalty, lifts revenue per guest, and differentiates Sociotels from pure booking marketplaces.

*Next in line:* installable PWA and then a native mobile app; dynamic pricing suggestions; guest ID verification and digital check-in.

## 11. Assumptions

- Direct bookings and a channel manager can share one inventory source.
- The first release targets web and mobile web, not a native app.
- GST is shown at 12% as a demo placeholder; the current rate for rooms up to ₹7,500 per night is 5% without input tax credit (effective 22 Sep 2025), and rates are configurable per property ([official PIB release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2167151&lang=2&reg=48)). Confirm the applicable tax treatment for each property with a tax professional.
- Sociotels' settlement model (who collects payments and pays out to properties) is still to be decided.
