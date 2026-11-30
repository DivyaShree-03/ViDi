# Shift coverage policy for the prototype

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • Who may assign a replacement

Plain server rules choose whom to ask. A worker chooses whether to accept. An owner sees the gap until an eligible worker explicitly accepts. No answer, spoken availability and an earlier offer are each insufficient evidence of acceptance.

## DEFAULT • Trigger and eligibility, in order

1. A confirmed absence opens one request for the affected position. Owner search reuses that request. An already covered shift returns its current assignee.
2. Use the remaining interval from the later of now and shift start through shift end. Stop at shift end. Exclude the absent worker, anyone recorded absent on that position, inactive workers and other shops.
3. Require the exact required skill in the owner-entered skill list, explicit availability covering the entire remaining interval, and a known overtime balance for the shift's week. Skill labels must match exactly after normalization. No fuzzy model judgment.
4. Exclude anyone with an overlapping current assignment or a pending offer for an overlapping interval. Intervals touching only at an endpoint do not overlap. Treat a recorded absence from another overlapping shift as unavailable. Exclude everyone previously offered this request. Recheck every condition immediately before creating or accepting an offer.
5. Rank the survivors by ascending approved overtime minutes for that week, then by stable worker ID ascending. Skills and availability are entry conditions. Extra skills provide no bonus. Keep display names, language, absence reasons and pending overtime claims out of the ordering.

## DEFAULT • Offer lifecycle

Offer to one person at a time, for five minutes or until shift end, whichever comes first. At the exact expiry instant the offer is expired. On decline, expiry or invalidation, try the next eligible worker. Recompute ranking from current records each time. Cap the request at three distinct offers total, including failed or expired offers. If no candidate is eligible, the cap is reached or the shift ends, mark needs_owner and surface the reason. An owner may request a fresh eligibility check after a roster change while time and unused attempts remain.

First valid acceptance of the current offer wins. In one transaction recheck deadline, open request, offer ID, worker session, assignment overlap and roster revision. If the position changed, invalidate the stale offer and re-evaluate. Duplicate acceptance by the same operation returns its receipt. A late yes from a previous candidate never displaces a confirmed worker. If the accepted replacement later reports absent, create a new request for that absence while retaining earlier history. Count the position once when reporting open gaps.

## DEFAULT • Worked examples and pass conditions

| Situation | Expected result |
|---|---|
| Seeded S01, Ravi absent | Offer to Meena, then Arjun if needed. Selvi lacks welding; Raju is already assigned during the interval. |
| Arjun's seed balance is changed to zero in a test copy | Meena W02 wins the tie over W03. |
| Both candidates decline | Two attempts, needs_owner, one open gap. A third offer cannot be invented. |
| Meena opens the offer before expiry and accepts after expiry | Reject her stale reply. Arjun can still accept his own live offer. |
| A second position needs cover at the same time | Serialize selection and acceptance so one candidate cannot hold overlapping offers or assignments. |
| Server restarts during a pending offer | Restore its saved deadline. Resume or expire it once. |
| Owner requests cover twice | Return the same request, attempt count and outstanding offer. |
| Owner changes the required skill while an offer is pending | Invalidate outdated offer; check availability and skill again. |

## OPEN • Shop policy for a real pilot

Validate the meaning of qualification, any site-specific clearance, rest and hour limits, source of approved overtime, offer duration and escalation contact with the operator. Unknown mandatory constraints make the position manual-only. The demo's tie rule is predictable but may repeatedly favor one ID; review actual distribution before adopting it in a shop.
