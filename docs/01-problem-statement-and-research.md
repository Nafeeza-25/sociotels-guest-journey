# Task A: Product Research & Problem Identification

**Assignment:** Design a Digital Guest Journey for Sociotels  |  **Candidate:** Nafeeza Zakir  |  **Role applied for:** Product & Technology Fellow (Digital Systems & Technology)

---

## 1. Context

Sociotels is building a network of community-oriented hospitality spaces. Its first participating property is Natura Backpackers Community Hostel in Puducherry, and the plan is to expand to other cities. The scenario for this task is a traveller who discovers Sociotels online, compares options, checks room and bed availability, books, communicates with the property, extends the stay and gives feedback.

## 2. How this research was done (and its limits)

| Method | What I did |
|---|---|
| Desk research | Read industry material on OTA commissions, double bookings and channel managers (sources at the end). |
| Product review | Reviewed the supplied fellowship task note and role description to understand the requested guest journey and assessment scope. |
| Journey analysis | Walked the full guest journey as a traveller and listed every point where a guest must stop, guess, or ask someone. |

**Limit:** I have not interviewed guests or owners. The personas below are **hypotheses built from desk research**, and section 7 lists how I would validate them in the first two weeks of a fellowship. Figures are quoted only where a source supports them.

## 3. Who we are designing for

These are provisional personas to make the journey concrete. Their ages, circumstances and goals are illustrative; no user interviews have been completed.

| | **Traveller (Priya, 24)** | **Extended-stay professional (Rohan, 29)** | **Independent owner / manager (Meera)** |
|---|---|---|---|
| Goal | Meet people, safe, affordable beds | Work remotely for 3–8 weeks from a good base | Fill beds without losing margin or double-booking |
| Context | Booking from phone, often last minute, often solo and female | Needs Wi-Fi, a desk, laundry and a monthly price | Runs 1–3 properties, WhatsApp and phone heavy |
| Success | "I know exactly which bed I get and what it costs" | "I can stay another week without renegotiating" | "One calendar, no surprises at check-in" |

## 4. Initial challenge hypotheses

### 4.1 Travellers looking for accommodation

1. **Bed-level uncertainty.** A guest may want to choose a lower or upper bunk, or keep a group close together. Test whether that preference matters enough to justify bed-level choice.
2. **Hard to compare.** Dorm beds, gender-restricted dorms and private rooms have different occupancy rules. Check whether the differences make it hard for guests to compare options.
3. **Price shock.** Guests may find fees, taxes, discounts and payment timing hard to compare. The LocalCircles poll is a signal about convenience-fee disclosure, not evidence about every price component or portal.
4. **Trust and safety**, especially for solo women: what room rules, property information and review signals help a guest decide? Validate these needs with women travellers and the property team.
5. **Friction after booking.** Questions about arrival and requests to extend may span phone, WhatsApp and booking channels. Review real enquiry logs before estimating the work or failure rate.

### 4.2 Professionals seeking extended stays

1. **Long-stay price clarity.** Test how guests compare nightly, weekly and monthly totals for stays of several weeks.
2. **Work needs.** Ask remote workers whether Wi-Fi quality, desks, quiet hours and co-working access affect their choice.
3. **Extension and continuity.** Test whether an existing guest wants to add nights or change units without re-entering their details.
4. **Paperwork.** Validate what monthly guests need for receipts and billing with both guests and the property team.

### 4.3 Independent property owners

These are **problem hypotheses**, not findings from owner interviews. The task note frames the scope around property discovery, booking, extended stays, property management and distribution. I treat these as assessment areas, not validated findings about owners' day-to-day needs.

1. **Margin pressure.** OTA commissions may make repeat direct bookings more valuable. The rate depends on the channel and commercial agreement, so this submission does not assume a fixed commission or market-share figure.
2. **Inventory coordination.** If the same unit is sold in several places, availability needs a reliable shared source. The prototype simulates one inventory; it does not connect to live channels or prove the current overbooking rate.
3. **Manual coordination.** Enquiries arriving across phone, WhatsApp and booking channels may require repeated staff work. I would inspect a short enquiry log with the property manager before treating the amount of work as measured.
4. **Guest continuity.** Messaging, extension and feedback could help a property retain the guest relationship after checkout. This is a product hypothesis to test, not evidence that current owners lack those tools.

## 5. Problem statement

> **Travellers need a clearer way to compare stays, choose a specific bed or room, understand the full price, and stay connected after booking. Independent operators may need better tools to coordinate unit-level inventory and guest communication across channels.**
>
> **Product hypothesis:** Sociotels could address these needs with a journey that treats a bed or room as the sellable unit and carries the guest from discovery to extension and feedback. Live cross-channel inventory is a proposed production capability, not part of this prototype. Interviews and operations data are needed to confirm the problem's size and priority.

## 5a. Competitive lens and positioning hypothesis

My framing is that a hostel stay is a relationship as well as a transaction. The product hypothesis is to join bed- or room-level choice, clear prices and post-booking communication for independent operators. That is a proposed position to test with guests and owners, not a claim that competitors lack these features or that demand is already proven.

This competitor review is desk research, not a live audit. The [Indian Express reported](https://indianexpress.com/article/explained/explained-economics/online-payments-tickets-price-rise-reasons-10916419/) a Yatra payment-step fee and wider drip-pricing concerns; that secondary report does not verify current hotel flows on individual portals.

| Signal | What the source supports | Limit and product implication |
|---|---|---|
| Airbnb's April 2025 announcement | Airbnb said total price display became the worldwide default, with fees shown before taxes. | Airbnb also says taxes are included earlier in some regions and always shown before checkout. Our tax-inclusive total is our own product choice, not a claim about Airbnb everywhere. |
| [Hostelworld's hostel guidance](https://www.hostelworld.com/blog/dorm-vs-private-room-in-a-hostel-how-to-choose/) | Guests choose a bed in a shared dorm or a private room; female-only dorms are one option. | It does not verify exact bunk selection in the current booking flow. This prototype tests that more specific choice. |
| [Booking.com's price guidance](https://developers.booking.com/demand/docs/accommodations/display-prices) | Its developer docs say to label whether taxes and charges are included or may apply. | Treatment varies by market and product. The prototype tests a tax-inclusive total for its India demo scenario. |
| LocalCircles travel-app survey (2019) | 60% of respondents said travel sites/apps did not disclose convenience fees upfront. The release reports 27,000+ votes from 12,000+ unique consumers across 200 Indian districts. | This is an older, self-selected poll, not a current representative estimate or a finding about any one named portal. It supports testing upfront fee disclosure. |
| India's 2023 dark-pattern guidelines | The official guidelines define false urgency and drip pricing among specified dark patterns. | This is a regulatory design constraint, not user research or legal advice. Show scarcity only when supported by the inventory and keep the full price visible. |

## 6. How Sociotels can address this through technology

### Prototype v3 design decisions

The prototype uses an eight-step journey from search to confirmation, tax-inclusive totals, an explicit ₹0 booking-fee line and optional extras that stay off until selected. “Left at this price” appears only when demo inventory supports it. Prices and availability are simulated; there are no live inventory or payment integrations.

The photo-led interface uses warm white, ink and deep green, with shared design tokens in `src/styles/tokens.css`. The README describes the flow and implementation. Property details, prices and availability are demo data.

Sources for these design patterns: [Airbnb's April 2025 announcement](https://news.airbnb.com/total-price-display-is-now-standard-globally); [LocalCircles' 2019 travel-app poll](https://localcircles.com/a/press/page/travel-apps-survey); [Government of India, Guidelines for Prevention and Regulation of Dark Patterns, 2023](https://consumeraffairs.nic.in/sites/default/files/The%20Guidelines%20for%20Prevention%20and%20Regulation%20of%20Dark%20Patterns%2C%202023.pdf).

| Challenge | Product answer | Where it is in the prototype |
|---|---|---|
| Bed-level uncertainty | Bunk map with lower/upper beds, demo availability and group selection | Room & bed selection screen |
| Price shock | Running price breakdown with base, long-stay discount, extras, voucher and taxes | Sticky summary in the room-to-payment flow |
| Trust and safety | Female-only dorm booking confirmation | Guest details step |
| Friction after booking | Booking-linked messages, WhatsApp hand-off and calendar download | Messages and confirmation |
| Extensions | Demo availability check for the same bed, then alternatives | Extend stay tab |
| Long-stay logic | 8% weekly and 20% monthly demo discounts, co-working desk pass, receipts | Rate selector and guest extras; receipt download from confirmation or trip details |
| Commission and double bookings | A shared inventory and channel-manager connection are proposed for production; the prototype uses simulated inventory | Technical note |
| Guest relationship | Property events, voucher codes and feedback | Trip event RSVPs, voucher field and feedback form; partner referral reporting is not shown in the prototype |

## 7. How I would validate this

1. Five 20-minute interviews with guests who stayed at Natura (including at least two women travelling alone and one remote worker).
2. A short chat with the Natura manager and the Sociotels team about how a typical booking arrives today, what goes wrong, and which channels are in use.
3. A one-week log of enquiries (source, question, outcome) to size how many are repeat questions the platform can answer.
4. Prototype walkthrough with five users and a task-success measure: "book a lower bunk for 3 nights" and "extend by 2 nights".

## 8. Assumptions

- Sociotels wants direct bookings first and OTA distribution through a channel manager second.
- A bed is the unit of sale for dorms and a room is the unit for private rooms.
- Payments go through an Indian payment gateway supporting UPI and cards; none is implemented in the prototype.
- All property details, prices, reviews and events in the prototype are **demo data**. Only the name "Natura Backpackers Community Hostel" and the WhatsApp number come from Sociotels' own material.

## Sources and evidence quality

- Airbnb Newsroom, total-price display becomes its worldwide default, 21 April 2025. Company announcement; useful for the announced product pattern, not an independent outcome evaluation. URL: [https://news.airbnb.com/total-price-display-is-now-standard-globally](https://news.airbnb.com/total-price-display-is-now-standard-globally)
- The Indian Express, report on online platform fees and drip pricing. Secondary news coverage of a Yatra example and broader sector context; not a direct review of current MakeMyTrip or Goibibo hotel screens. URL: [https://indianexpress.com/article/explained/explained-economics/online-payments-tickets-price-rise-reasons-10916419/](https://indianexpress.com/article/explained/explained-economics/online-payments-tickets-price-rise-reasons-10916419/)
- LocalCircles, consumer poll on online travel apps and fee disclosure, 5 November 2019. Self-selected survey with 27,000+ votes from 12,000+ unique consumers across 200 districts; old and not a representative estimate of current behavior. URL: [https://localcircles.com/a/press/page/travel-apps-survey](https://localcircles.com/a/press/page/travel-apps-survey)
- Government of India, Guidelines for Prevention and Regulation of Dark Patterns, 2023. Official regulatory source; cited as a design constraint, not as user-preference research. URL: [https://consumeraffairs.nic.in/sites/default/files/The%20Guidelines%20for%20Prevention%20and%20Regulation%20of%20Dark%20Patterns%2C%202023.pdf](https://consumeraffairs.nic.in/sites/default/files/The%20Guidelines%20for%20Prevention%20and%20Regulation%20of%20Dark%20Patterns%2C%202023.pdf)

No primary interviews, owner operations data or competitor-site audit were completed for this prototype. Research claims above are linked to their cited sources; the product decisions are hypotheses for further validation.
