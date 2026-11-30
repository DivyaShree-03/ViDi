# Contract for five spoken workforce actions

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • One turn proposes one action

The allowed names are mark_present, report_absence, claim_overtime, find_replacement and get_summary. A tool call proposes an action. The server decides whether its fields and permissions are valid. When meaning is uncertain, ask one short question in the user's language. A clarification is a conversation state, not a sixth action.

## DEFAULT • JSON passed between interpretation and review

The examples below are data records, not provider syntax. This is the normalized application format after the server resolves a unique date and shift. Exactly five top-level keys are allowed. Version is the integer 1. Status is ready, clarify or unsupported. Action is a listed name or null when unknown. Arguments contain only the applicable fields below. Question is null except in clarify. Empty or untrusted fields cannot produce a ready record.

```json
{
  "version": 1,
  "status": "ready",
  "action": "report_absence",
  "arguments": {"service_date": "2026-11-30", "shift_id": "S01"},
  "question": null
}
```

```json
{
  "version": 1,
  "status": "clarify",
  "action": "report_absence",
  "arguments": {"service_date": "2026-11-30"},
  "question": "எந்த ஷிப்ட்?"
}
```

## DEFAULT • Per-action fields, permission and result

| Name | Who | Required arguments for ready | What counts as success |
|---|---|---|---|
| mark_present | Worker, own current assignment | service_date, shift_id | In that shift's active interval, confirm self-report and return attendance receipt. A promise to come tomorrow is availability, outside this action. |
| report_absence | Worker, own assigned position | service_date, shift_id | Before shift end, confirm absence, save it and open one fill request. Reason is optional in speech and discarded. A positive statement of availability cannot create absence. |
| claim_overtime | Worker, own worked shift | service_date, shift_id, minutes | After shift ends and a present record exists, confirm positive whole minutes and return pending claim receipt. “Two hours” becomes 120. Pay and approval are separate. |
| find_replacement | Owner, own shop | service_date, shift_id | For a recorded uncovered absence, show existing offer or confirm starting/resuming an eligible search. Existing offers and attempt limit survive this request. |
| get_summary | Owner, own shop | service_date | Return a read-only dated snapshot. With no date, ask which day unless a date is explicitly selected on the owner screen and shown in the response. |

service_date is a local calendar date in year-month-day form; shift_id is a roster ID; minutes is an integer. The server obtains actor, shop, language, clock and operation ID from trusted session/request context. Never accept worker identity inferred from a voice or a spoken name. In tests, use S01 for the two shift report examples, S01 and 120 for a later overtime case, S01 for a replacement search and Nov 30 for the summary. Reset or advance the fixture independently for each case.

## DEFAULT • Confirmation and clarification

Resolve relative dates against the moment the clip was recorded. Speak the full local date and shift before a write. Allow Confirm, Change and Cancel by voice or touch. An offer reply is bound to one pending offer. A yes is meaningful only if the session has one current pending prompt. A worker asking about a coworker receives an access explanation. No matching assignment gets a roster-check message.

Missing shift, conflicting negation, unclear amount, multiple intents, or an unmappable transcript blocks execution. Ask about the first missing decision, for example “இன்று வர முடியுமா, முடியாதா?” or “कौन-सी शिफ्ट?” After two unsuccessful clarification turns, show retry and contact-owner options and discard the proposal. Unsupported requests exit without a write. Reject unknown keys, extra tools, invented IDs and changes to a previously confirmed payload. Provider scores and model self-ratings cannot override these rules.

## OPEN • Provider specifics

The final LLM model, strict schema options, available scores and response envelope require a documented integration test. Adapt the provider to the application contract. Keep tool schemas narrow and check the returned arguments before execution. [OpenAI function calling](https://platform.openai.com/docs/guides/function-calling) · [Anthropic tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
