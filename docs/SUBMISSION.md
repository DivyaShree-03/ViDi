# Round 2 delivery and three-minute demo

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • Deliverables

Submit one public GitHub repository, one public or unlisted YouTube video no longer than three minutes, and one text-readable PDF deck. The supplied Round 2 FAQ screenshot specifies at most 30 pages and 10 MB, and says the live link is optional. If supplied, it must be public, reachable during evaluation and show the same prototype. The screenshot says one teammate may submit; the public repo stays public through Round 2 results, or through Round 3 if shortlisted.

## OPEN • Verify the live form before relying on the schedule

The team's target is end of Nov 30 IST. The dashboard lists a Nov 27–30 build; retrieved event-page versions give both Nov 29 and Nov 30 as submission dates. The supplied round-specific FAQ allows any of five themes, whereas event-page copy mentions a common statement. Check the signed-in form for the exact cutoff, track, any common statement, optional live link and upload limits. Record its wording before finalizing the entry. A registration closing hour is not evidence of the submission closing hour. [Dashboard](https://hackos.scaler.com/wispr/dashboard.html) · [Event page](https://hackos.scaler.com/wispr/)

## DEFAULT • GitHub handoff

The README opens with who uses the product, the absent-worker story, supported and tested languages, exact startup instruction and the local address. Include the Compose definition, persistent database volume, fictional seed, explicit reset instructions and an .env.example with placeholders for every environment variable. Identify required provider keys for each live feature and the precise tested provider/model choices. Keep secrets and private clips outside the repo.

Check a fresh clone with no .env or keys. Run docker compose up and open the main screen. Then configure test credentials privately and run the real voice journey. Restart and verify the saved result. Document how to open independent worker and owner sessions, what time the demo clock shows, and how to advance it. A fixture or sample transcript should be labeled wherever it appears. Record the commit used for filming.

## DEFAULT • YouTube script • target 2 minutes 50 seconds

| Time | Show | Say or do |
|---|---|---|
| 0:00–0:17 | Owner roster with S01 assigned to Ravi | “This shop needs one welder at eight. When Ravi can't come, the owner needs to know whether anyone has actually agreed to cover.” |
| 0:17–0:47 | Ravi's worker page and live mic | Say “இன்னிக்கு காலை ஷிப்டுக்கு வர முடியாது.” Let the audience hear the read-back. Confirm Nov 30 morning. Show the saved absence receipt. |
| 0:47–1:12 | Owner page with one open gap | “Ravi's report is saved. The position is still open. Selvi lacks the required skill. Raju is already assigned. Meena is eligible and has fewer overtime minutes than Arjun.” |
| 1:12–1:37 | Meena's own session | Show the addressed offer, role and times. Meena accepts. Return to the owner view and show the gap close. |
| 1:37–2:00 | Owner microphone and Play | Ask who covers today's morning shift. Play the Tamil response. Point to one absence, one covered and zero gaps. Show that Meena has yet to check in. |
| 2:00–2:22 | Separate labeled test turn | Give an ambiguous absence report with two possible shifts in a test fixture. Show one short question and no write. Cancel it. |
| 2:22–2:50 | Results, repo and limits | State the number of actual speakers and clips, one observed error or remaining uncertainty, and the cutoff for calling the owner. “The next test is whether one shop fills a gap faster using this workflow.” |

Use real microphone audio, legible captions and fictional names. Time the exported file itself. Keep the remaining ten seconds as margin.

## DEFAULT • Pitch deck outline • eight text-readable slides

1. **Problem.** A received absence report leaves the supervisor with an unresolved staffing decision. Describe one operator interview if completed and label any illustrative story.
2. **Users and current practice.** Show the worker, owner and replacement, the current contact sequence, and which delays were observed. Give actual interview counts.
3. **Product.** Follow the reported absence, confirmed interpretation, eligible offer, explicit acceptance and dated owner brief. Explain why the worker speaks.
4. **Addressable market.** Define the reachable segment as shift-based shops with a maintained roster and qualified substitutes. Estimate reachable shops × evidenced adoption × validated price per shop per month. Label assumptions, units and source dates. If inputs are missing, show the calculation method and leave the estimate open.
5. **Architecture and dependencies.** Name actual STT, tool-calling model, TTS, storage and hosting. For each list billing unit, measured usage per completed workflow, current verified rate or “unverified”, and outage fallback. Add retries to unit cost. Report total cost only from verified inputs.
6. **Evidence.** Show actual clip counts, language and noise split, critical reversals, incorrect writes, expiry and duplicate-acceptance tests. Distinguish goals from measured outcomes.
7. **Launch plan.** Recruit one shop, reconstruct recent absences, then run a shadow pilot alongside its existing process. Compare median time to accepted cover, fraction still open at shift start and owner contacts per incident. Expand only after the owner and workers review failures.
8. **Limits and next decision.** State browser reach, quality of roster data, tested languages and open workplace rules. Ask for one pilot partner and name who will review ambiguous cases.

## DEFAULT • Submitter's last check

Open repo and video signed out. Inspect PDF size, page count and copyable text. Check live URL if included. Match the deck, video and repo commit. Confirm the form still accepts edits before clicking Submit. The supplied FAQ says a failed verification may return to draft for correction before the deadline, while a verified entry is final. Record the verified result and retain the submitted links. A saved draft alone is insufficient evidence of submission.
