# Stage 2 prep notes (for you, not for submission)

Stage 2 is a technical presentation and discussion. They said they value *understanding over blind reliance on AI-generated code*. Use this to make sure you can defend everything.

## 1. 10-minute demo script
1. (30s) The problem in one sentence, the two guest segments, and independent owners.
2. (3 min) Live demo: search → results → property → exact unit and guest assignment → guest details → all-in review → declined UPI/retry → successful payment → confirmation.
3. (2 min) My bookings → chat → **extend +5 nights conflict** → feedback shows on property page.
4. (2 min) Architecture: unit_nights guard, holds, webhook-based payments, AxisRooms sync.
5. (1 min) Scale to 100 properties; three features.
6. (1.5 min) What I used AI for, what I understood, what I'd do next.

## 2. Read these files until you can explain them without looking
- `src/store.js`: demo seed re-anchored to today while preserving guest-created data.
- `src/api.js`: browser-side data boundary; current simulated API operations.
- `src/domain/inventory.js`, `pricing.js`, `occupancy.js`, `bookings.js`: availability, quote, guest assignment and booking rules.
- `src/main.js` and `src/pages/`: router, page rendering and eight-step booking flow.

## 3. Questions to expect, with short answers
| Question | Answer |
|---|---|
| Why plain JS, not Next.js? | No build step keeps the prototype straightforward to run and review. I'd use Next.js for production for SEO and structure. |
| How do you stop two guests booking the same bed? | Production: a `unit_nights(unit_id, night)` primary key inside a transaction, plus a final re-check at payment. The prototype re-checks in `confirmBooking`. |
| What if payment succeeds but the user closes the tab? | The gateway webhook is the source of truth; it confirms the booking idempotently. |
| Why a 10-minute hold? | Prevents someone losing a bed mid-payment while not blocking inventory for long. Expired holds are released by a scheduled job. |
| How would AxisRooms fit? | Two-way sync: our bookings push availability out; channel bookings write `unit_nights`. Needs partner credentials, so first test with sandbox or import/export. |
| Why not PHP? | They allowed any stack. I recommend Laravel for the production backend to match their preference; the engine design is language-neutral. **Be honest about your PHP experience.** |
| What is simulated? | Payments, emails, chat replies and channel sync; demo availability and other guest activity are seeded. |
| What would you build next? | Real backend with the schema in the technical note, then AxisRooms sync, then WhatsApp flows. |
| Where did AI help and where did you decide? | Be specific and truthful (see README disclosure). |

## 4. Things to double-check before you submit
- [ ] Run the prototype with `python tools/serve.py` and the 17 tests with `npm test`. Automated browser tests have not been built.
- [ ] You rewrote the "My contribution" part of the README truthfully.
- [ ] Your resume claims match what you say about PHP and backend skills.
- [ ] GitHub repository is **public or shared with them**, and the live URL opens.
- [ ] Drive folder contains every deliverable and is shared with the Sociotels addresses.
- [ ] Acknowledgement email sent.

## 5. Known gaps to mention before they find them
- No real backend, payments or channel sync.
- Property details, pricing and availability are demo data. Unsplash photos are representative stock images, not real property photos; credits are in `ATTRIBUTIONS.md`.
- No automated browser tests. The 17 engine unit tests pass.
- Desktop and phone-width booking were hand-tested with no console errors. Visible, un-throttled transition rendering was not verified; no screen-reader audit was run.
