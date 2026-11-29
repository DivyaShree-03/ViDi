# From a worker's voice to a covered shift

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • Five boxes

| Box | Receives | Produces | Who controls the outcome |
|---|---|---|---|
| 1. Capture and transcribe | A deliberate mic recording in the selected language | Transcript or a retry state | Worker controls capture. Speech provider supplies text. |
| 2. Interpret and confirm | Transcript, role, local date and permitted roster context | One proposed action, one question, or a stop | Model interprets words. Server validates and binds real identifiers. User confirms changes. |
| 3. Record | A validated confirmation and a unique request reference | Durable receipt and, for an absence, an open coverage request | Database transaction. A failed transaction changes neither attendance nor coverage. |
| 4. Find cover | Open request, current skills, availability and assignments | One addressed offer, a confirmed replacement or a visible unresolved gap | Deterministic server rules and the invited worker's reply. |
| 5. Brief the owner | Shop, date and a single committed snapshot | Dated text plus optional audio of that exact text | Database supplies counts. A language template renders them. TTS reads them. |

## DEFAULT • One complete interaction

1. The browser starts a session for fictional Ravi. The server supplies the current shop, worker and available shifts. The worker's name in the transcript cannot change the session.
2. Ravi reports an absence. A language model extracts the meaning. The server resolves “today” against the time of the utterance in Asia/Kolkata and binds the unique matching shift. An unclear field activates clarification.
3. Ravi hears the date and shift and confirms. A single transaction stores the attendance change, coverage request and operation receipt. The rules engine can resume from that saved request after a restart.
4. Meena opens the worker view. Accept and decline belong to that particular offer and session. The server rechecks eligibility, expiry and current ownership before assigning her. Meena's promised attendance remains distinct from a check-in.
5. The owner asks for today's brief. The query counts recorded absences, covered absences, unresolved gaps and pending overtime claims. It includes a snapshot time. Refreshing gets new facts. Replaying reads the prior snapshot.

## DEFAULT • Ownership at the boundaries

Only the server reads or writes the database. Worker queries are limited to the worker's own roster, proposals and offers. Owner queries are scoped to one shop. Keep transcript interpretation separate from authorization. An instruction embedded in a transcript cannot add a tool or grant the owner role. A model request never executes automatically.

Use one server clock, one persistent volume and short transactions. On refresh or a lost response, look up the original receipt before offering retry. Poll pending offers on active worker pages and run a periodic sweep on the server for deadlines. Recheck deadlines at every reply so a delayed sweep cannot make an expired offer valid. Store the accepted assignment independently of audio playback.

## OPEN • Tests before extending this design

Verify how quickly a worker with an open browser actually sees an offer. A closed browser is unreachable in this MVP. A production pilot needs a contact channel, identity method and roster update process agreed with the shop. The supplied tool-use guides distinguish model calls from application execution. Anthropic's workflow guidance motivates the bounded handoff here. [Anthropic workflows](https://www.anthropic.com/research/building-effective-agents) · [Tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview) · [Function calling](https://platform.openai.com/docs/guides/function-calling)
