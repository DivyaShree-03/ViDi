# Failure analysis and recovery

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DEFAULT • Where a small error can spread

Gordon explains how a crack tip concentrates stress even when the average stress looks modest. The analogy here is the transition from language to a roster write. Losing one negative ending can reverse an absence, start a replacement search and produce a confident but wrong brief. Test that transition under pressure. Gordon supplies the engineering principle; the software controls below are proposed design decisions. See *Structures: Or Why Things Don't Fall Down*, supplied PDF pages 48–50, “Stress concentrations”.

## DECIDED • Safe outcomes

An uncertain interpretation gets a short question in the speaker's language. A worker's silence never fills a position. An owner can always see unresolved coverage when the roster is available. Reserve “saved”, “offered” and “accepted” for committed facts.

## DEFAULT • Failure register and how to exercise it

| Inject this failure | Detection | Safe fallback and visible result |
|---|---|---|
| Mic denied, missing or interrupted | Browser capture fails or recording is cancelled | Explain how to enable mic. Offer retry or manual contact. Discard cancelled turn. |
| Silence, machinery or two people talking | Empty result or contradictory action | Ask the worker to repeat one short sentence. After two failed clarification turns, exit without saving. |
| STT drops a negative ending | Read-back disagrees with intended action, even if score looks high | Require explicit confirmation for writes. Allow correction or cancel. Include minimal pairs in testing. |
| Date, shift, name or overtime unit misheard | Multiple matches, invalid amount or caller differs from target | Ask only about the ambiguous field. Bind identity from the session. |
| A model returns malformed, novel or multiple tools | Contract check fails | Block execution. Ask which supported task the worker means. |
| An otherwise clear utterance requests another person's record | Permission check | Return local-language access message. Reveal no coworker attendance to a worker. |
| Request, retry or browser refresh arrives twice | Operation reference and business uniqueness | Return the first receipt. Reject reuse with changed content. |
| Network dies after confirmation | Client has no receipt | Show “Checking whether it saved”. Reconcile using the same operation reference before retry. |
| Roster changes while the worker is confirming | Revision mismatch | Show updated time and worker; require fresh confirmation. |
| Worker reports present and then absent for same shift | Conflicting attendance | Keep earlier record and route correction to owner for manual review. Explain that it is unresolved. |
| Nobody qualified, available or reachable | Eligibility list empty, declined offers, deadline or cap | Keep gap open and show owner the reason. No automatic assignment. |
| Two accepts or two overlapping offers race | Transaction rechecks active offer and eligibility | Exactly one valid assignment; losing reply gets current status. |
| Clock crosses midnight or a shift spans two dates | Compare local service date and stored instants | Read back full date and use shift start date. Expiry uses server time. |
| App restarts or database is locked/full | Startup reconciliation or write failure | Roll back partial writes. Show retry, restore pending deadlines, keep the durable roster. |
| Bad provider key, timeout, unsupported codec or quota exhaustion | Explicit provider error | Load main screen, explain which feature failed, allow a bounded retry. Switch provider only when configured and disclosed. |
| Brief is stale, speech fails or audio pronounces names badly | Snapshot timestamp, playback failure or listener correction | Keep dated text visible, let owner refresh or replay, report pronunciation separately. |
| Worker closes the tab or starts another shift before replying | Offer expiry or overlap on recheck | Expire/invalidate and try next candidate. A browser-only demo cannot guarantee delivery. |
| Wrong demo clock, data leak or accidental real recording in public repo | Startup banner, role tests, pre-publication inspection | Label demo time, restrict access, strip real worker records and recordings before publishing. |
| Unknown state after a fault | No consistent receipt or roster snapshot | Stop automatic actions for that position. Owner checks the roster before another offer. |

## DEFAULT • Recovery drill before recording

Use a disposable seeded database. Trigger one interruption after the absence is saved but before the offer is shown. Restart; Ravi must remain absent and only one request may exist. In a second run, interrupt after Meena accepts but before her browser receives the receipt. Retry with the same reference. Count one acceptance and one assignment. Finally disable TTS and compare the displayed brief with the database. Log failure stage, request reference and outcome without retaining raw worker speech.

## OPEN • Pilot-level risks

The failure register covers the specified prototype. New channels and real shops introduce additional risks. Resolve identity on shared phones, consent, data retention, incorrect roster ownership and escalation outside the browser before live employment use. Give each new incident a reproducible case and an owner.
