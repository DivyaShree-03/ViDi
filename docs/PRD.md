# Voice workforce agent • Product requirements

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • The job a user hires it to do

A worker tells the shop they cannot cover an assigned shift. Before that shift starts, the owner needs to know which position is open, whether a qualified person has actually accepted it, and which gap still needs a decision. Receiving a voice message alone answers only the first part. The product keeps the report, offer, reply and resulting roster together.

The intended users work in small factories and service shops in India. A worker reports their own status, hears what the system understood, corrects it and receives a receipt. An owner sees coverage across their own shop and can ask for a dated spoken brief. Tamil is the first demonstration language. Hindi is a product requirement with its own validation gate. A Tamil result cannot establish India-wide reliability.

## DEFAULT • One shop, one measurable outcome

Start with a fabrication shop where one morning welding position must be covered. Voice lets someone say an ordinary sentence on a phone without finding a date field, shift code or worker number. The scheduled roster supplies context. Voice is most useful when the worker can also correct a misunderstanding out loud. A noisy workshop is a test condition.

Primary outcome: time from a confirmed absence to an eligible worker accepting. Also count gaps still open at shift start, owner follow-up contacts and assignments later corrected. Compare with the same shop's current process on similar shifts. A faster acknowledgment alone does not establish faster coverage.

## DECIDED • MVP boundary

Deliver a mic-first web app, two role views, five named workforce actions, database-backed receipts, rules-based offers and a spoken owner brief. Include decline, expiry, clarification, replay and a visible unresolved gap. Replacement acceptance is a reply to a specific offer. Overtime is a claim for review. Phone calls and WhatsApp are outside this build.

## DEFAULT • Things deferred

Defer payroll, biometrics, location tracking, employee performance scoring, automatic overtime approval, production identity onboarding and multi-shop rollout. Use a labeled demo role switch and fictional staff. A spoken statement of presence is self-reporting. An accepted shift is scheduled coverage, distinct from physically arriving.

## DEFAULT • The demo and its finish line

Freeze the demo clock at 06:30 IST on Nov 30, 2026. Ravi says he cannot come for today's morning shift. The app asks him to confirm the exact date and shift. After he confirms, the owner sees one open welding position. Meena sees an offer in a second browser session. She accepts. The owner asks who is covering and hears that Meena accepted, while Ravi's absence remains recorded. Restart the app and show the same outcome. Repeat with nobody accepting and show the owner an open position.

## OPEN • Business evidence

How often does this happen in a particular shop? Does the owner keep a current roster? Will workers respond through a web page in time? Interview the last person who arranged cover and reconstruct the last three incidents from records they agree to show. Record the elapsed time, number of contacts, final outcome and exceptions. The supplied MSME research is background for choosing a segment. It establishes neither shift frequency nor willingness to pay for this product. [SIDBI sector report](https://www.sidbi.in/uploads/publicationreport/Understanding-Indian-MSME-sector-Progress-and-Challenges%20-Unabridged-Version-07-07-2025.pdf)
