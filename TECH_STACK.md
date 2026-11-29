# Technology choices and provider contracts

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • What the prototype requires

Use Next.js and Tailwind for the web interface. Capture a short recording on an explicit mic press. Use Wispr Flow as the first speech-to-text candidate and a separate voice service for replies. Use a tool-capable language model, a persistent database, and ordinary server logic for staffing decisions. A fresh Docker Compose start must show the main screen with sample data even when all provider credentials are missing.

## DEFAULT • Smallest working deployment

| Part | Default | Reason or switch condition |
|---|---|---|
| Application server | Node in the same Next.js application | One service handles both views, roles, tool validation and database writes. FastAPI is an alternative if the team selects a Python voice pipeline. |
| Database | SQLite on a persistent Compose volume | Five workers, one shop and one application process are sufficient for this demo. Consider Supabase when multiple deployments need shared storage. |
| Speech input | Short completed clip sent by the server to Wispr | Push to talk gives a clear end to a turn. Compare Sarvam on the same recordings if access or accuracy is inadequate. |
| Language model | One model with structured tool requests | Select the model the team can test with a real key. Validate each request in the application. |
| Speech output | Sarvam first, Google as an alternative | Compare the same Tamil date, name and shift with a fluent listener before switching. |
| Owner brief | Fixed Tamil/Hindi sentence patterns filled from one database snapshot | Spoken and visible counts come from the same text. No additional summarization call is needed. |
| Transport | Browser requests and periodic refresh | A second tab can receive an offer. LiveKit and Pipecat become relevant if real-time conversation or a phone channel is later required. |

## DEFAULT • Two replaceable boundaries

**Transcribe** takes audio bytes, the actual recording format, the chosen language and a request ID. It returns text, provider/model identification where available, elapsed time and an outcome such as success, silence or unavailable. A provider score is optional and retains its original meaning. A failure must never become an empty successful transcript. Keep cleanup and format conversion inside this boundary.

**Speak** takes the exact displayed text, language and request ID. It returns playable audio or an explicit unavailable outcome. Retry playback without rerunning the roster query or repeating a workforce action. The page displays the brief immediately. The worker or owner can read it while audio loads.

## OPEN • Provider verification sheet

For each selected provider, record the official documentation link, tested model, account access, auth method, accepted input format, output shape, supported language choices, tested clip duration, quotas, price and retention terms. Record the date and result of a real request. Account access, quality, costs and latency for this team's deployment remain open until verified. Use only server-side secrets and placeholder values in the example environment file.

Wispr documents REST and WebSocket access and describes automatic edits. Verify that negation survives those edits. Sarvam documents short-file recognition and code-mixed output, and lists languages for speech synthesis. Framework latency figures do not measure this workload. [Wispr](https://api-docs.wisprflow.ai/introduction) · [Sarvam input](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview) · [Sarvam output](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/set-the-language) · [Pipecat index](https://docs.pipecat.ai/llms.txt) · [LiveKit voice quickstart](https://docs.livekit.io/agents/start/voice-ai-quickstart/)
