# Records, relationships and a repeatable demo roster

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DEFAULT • Shared conventions

One fictional shop, F01, uses Asia/Kolkata. Stable IDs identify people and positions. Store actual instants with a timezone and display them in IST. The service date is the local date when the shift starts, including overnight shifts. One shift row represents one staffed position. Two welders needed at the same time means two positions. An empty value means unknown or unassigned. Never treat it as attendance, consent or availability.

## DEFAULT • Record dictionary

| Table | Fields and meaning | Identity and constraints |
|---|---|---|
| workers | worker_id, shop_id, display_name, language, active, skills (list of owner-entered skill labels), prior_ot_minutes (approved opening balance for the demo week), balance_week_start | Stable ID within shop. Names need not be unique. Use explicit skill labels. |
| availability | worker_id, available_from, available_until | Each row is an explicit interval. No row means unavailable for automatic offers. |
| shifts | shift_id, shop_id, label, service_date, starts_at, ends_at, required_skill, original_worker_id, assigned_worker_id, revision | One position. Keep original worker for history. Current assignee becomes empty on confirmed absence and becomes the accepted replacement on fill. End follows start. |
| attendance | worker_id, shift_id, status (present or absent), recorded_at, operation_id | Unique worker and shift. Missing row means unreported. A later conflicting statement requires owner review. |
| overtime_claims | claim_id, worker_id, shift_id, minutes, status, created_at, operation_id | Positive whole minutes. MVP creates pending claims only. One pending claim per worker and shift. A changed claim needs review. |
| fill_requests | request_id, shift_id, absent_worker_id, state, opened_at, accepted_worker_id, closed_at | State is searching, offered, filled or needs_owner. One unresolved request per position. |
| offers | offer_id, request_id, candidate_id, order_number, offered_at, expires_at, answered_at, state | State is pending, accepted, declined, expired or invalidated. Unique request and candidate. At most one pending offer per request. |
| operations | operation_id, shop_id, actor_role, actor_id, kind, target_id, submitted_at, result, receipt | Unique per logical confirmation or offer reply. A repeated operation with different content is rejected. Store minimal receipt data. |

Transient proposals carry the interpreting session, resolved fields, roster revision and expiry. They may live in server memory for this single-process demo. After restart or expiry ask for a fresh proposal. Committed receipts persist. Demo owner O01 belongs to F01 via server session configuration. Production identity and membership are OPEN.

## DEFAULT • Seed exactly five fictional workers

Demo clock starts Mon Nov 30, 2026 at 06:30 IST. All balances refer to the week starting that day and are fictional opening values for ranking tests. All five workers are active.

| Worker ID | Name | Language | Skills | Explicit availability Nov 30 IST | Prior OT minutes |
|---|---|---|---|---|---:|
| W01 | Ravi | Tamil | weld | 08:00–12:00 | 0 |
| W02 | Meena | Tamil | weld | 08:00–12:00 | 0 |
| W03 | Arjun | Hindi | weld | 08:00–12:00 | 60 |
| W04 | Selvi | Tamil | pack | 08:00–12:00 | 0 |
| W05 | Raju | Hindi | weld, pack | 08:00–12:00 | 0 |

| Position | Label and skill | Nov 30 IST | Original and current assignee |
|---|---|---|---|
| S01 | Morning welding, weld | 08:00–12:00 | W01 Ravi |
| S02 | Morning packing, pack | 09:00–11:00 | W05 Raju |

Start with no attendance, claims, offers, requests or receipts. Raju's packing shift conflicts with S01 even though Raju can weld. Selvi lacks the required skill. Meena ranks before Arjun. After Ravi confirms absence and Meena accepts, S01 retains W01 as original, W02 becomes current, Ravi has one absent record, Meena has no check-in, and the request has one accepted offer. Owner totals are one absence, one covered, zero gaps, zero pending claims.

## DEFAULT • Writes that must succeed together

Save absence, clear the current assignment, create the request and save the operation receipt together. Save acceptance, update the current assignment, advance its revision, close the request and issue the receipt together. A unique operation reference handles duplicate delivery. Business constraints handle two separate references for the same fact. After a restart, resume searches and expire old offers from saved deadlines. Re-seeding is an explicit local demo reset and must never happen on ordinary startup.

## DEFAULT • Counting the owner's brief

For the selected shop and service date, count absent attendance rows as reported absences. Count filled requests as accepted covers for those absence events. Count distinct positions with a recorded absence and no current assignee as open gaps. Count pending claims on shifts with that service date. If a replacement later reports absent, the original accepted cover stays in the history, and the position can be open again. Show that history beside the current assignee so a prior acceptance cannot hide a new gap.

## OPEN • Production records

Confirm who maintains skills, who approves overtime, how long receipts are needed, and how weekly approved totals enter the system. Until then ranking uses the dated opening balance; pending claims never change it. Unknown or stale week balances require owner review for that candidate.
