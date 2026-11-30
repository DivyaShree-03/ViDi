# ViDi — Voice Shift Coverage Demo

A voice-first shift absence and replacement workflow for a small fabrication shop (**Demo shop**, frozen demo day **Monday, November 30, 2026**).

- **Workers & Owner**: Ravi (`W01`) reports an absence for **Morning welding** (`8:00 AM – 12:00 PM`) in Tamil. The server atomically records the absence, opens the shift for cover, and ranks qualified, available replacements (`Meena W02` first, then `Arjun W03`; `Selvi W04` lacks welding; `Raju W05` is already on packing `9:00 AM – 11:00 AM`).
- **Supported speech**: Live Tamil (`ta-IN`) transcription via Sarvam (`saaras:v4`) behind a replaceable provider boundary (`src/lib/stt/transcribe.ts`), plus a built-in **Use Sample Transcript** path (`"iniki kalai shiftuk varamudiyaathu"`) so the full workflow works without API keys.

## Quick Start (Docker, No API Key Required)

```bash
docker compose up --build
```

Open **`http://localhost:3000`** in your browser.

- No `.env` file or API keys are needed to start the app.
- SQLite is stored in a persistent Docker volume (`vidi_data` mounted at `/app/data/vidi.db`).
- On the first run, 5 workers (`Ravi`, `Meena`, `Arjun`, `Selvi`, `Raju`) and 2 shifts (`Morning welding` 8:00–12:00, `Morning packing` 9:00–11:00) are seeded automatically.

## Session URLs (Open in Separate Tabs)

- **Home (Front Door)**: `http://localhost:3000/`
- **Ravi (Worker)**: `http://localhost:3000/worker/ravi`
- **Meena (Replacement)**: `http://localhost:3000/worker/meena`
- **Arjun (Replacement)**: `http://localhost:3000/worker/arjun`
- **Owner**: `http://localhost:3000/owner`

## Trying the Demo Without a Key

1. Open `http://localhost:3000/` and tap **Start the demo** (or go directly to `http://localhost:3000/worker/ravi`). Notice the **`key not set`** badge beside the mic and the **Use Sample Transcript** button next to the mic.
2. Tap **Use Sample Transcript**. It shows `"iniki kalai shiftuk varamudiyaathu"` labeled **`sample transcript`** and asks Ravi in Tamil to confirm reporting absent for **Morning welding** on **Nov 30, 2026**.
3. Tap **Cancel** first to verify nothing is saved (`Absences recorded: 0`, `Open shifts: 0`, Ravi still assigned).
4. Tap **Use Sample Transcript** again and tap **Confirm Absence**. Ravi gets a persistent receipt (`Absences recorded: 1`, `Open shifts: 1`).
5. Open `http://localhost:3000/owner` in one tab and `http://localhost:3000/worker/meena` in another tab:
   - Owner shows **`Morning welding shift open, waiting for Meena.`** (with the `sample transcript` badge).
   - Meena sees the **Nov 30, 2026 · 8:00 AM – 12:00 PM** offer with **Accept** and **Decline**.
6. Tap **Accept** as Meena. Owner updates to **`Meena is covering morning welding.`** (`Absences: 1`, `Covered: 1`, `Open Shifts: 0`).
7. Restart the containers (`docker compose restart` or `docker compose down && docker compose up`) and refresh both tabs — Meena is still covering and Ravi's absence receipt remains saved.
8. To run the decline path or start over, click **Reset Demo** in the footer of any screen.

## Trying the Demo With a Sarvam API Key (Live Tamil Voice)

1. Copy `.env.example` to `.env` (kept out of Git):
   ```bash
   cp .env.example .env
   ```
2. Set `SARVAM_API_KEY=<your-key>` inside `.env`.
3. Recreate/start the container so it picks up `.env`:
   ```bash
   docker compose up -d --build
   ```
4. Click **Reset Demo** if you ran the sample flow earlier.
5. On `http://localhost:3000/worker/ravi`, tap the mic button once to start recording (`பேசுங்கள்`), watch the recording timer, and tap again to stop (`நிறுத்து`). You can play back your clip, review the Sarvam transcript, and confirm, clarify, retry, or cancel.

> **Mobile note:** Browser microphone capture (`getUserMedia`) requires `localhost` or HTTPS. When opening from a phone over a network IP, use HTTPS or tap **Use Sample Transcript**.

## Local Development (Without Docker)

Requires **Node.js 24+** (uses built-in `node:sqlite`):

```bash
npm install
npm run dev
```

Run tests and type checks:

```bash
npx tsc --noEmit
npm test
npm run build
```

## Environment Variables (`.env.example`)

| Variable | Purpose | Default |
|---|---|---|
| `SARVAM_API_KEY` | Server-side Sarvam Speech-to-Text subscription key | *(empty — shows `key not set`)* |
| `STT_PROVIDER` | Speech provider boundary (`sarvam` or future `wispr`) | `sarvam` |
| `SARVAM_STT_MODEL` | Sarvam ASR model | `saaras:v4` |
| `SARVAM_STT_MODE` | Sarvam output mode | `transcribe` |
| `DATABASE_PATH` | SQLite database file path | `./data/vidi.db` (Docker: `/app/data/vidi.db`) |

## Documentation

Project blueprint and design documents are located in [`docs/`](./docs/):

- [PRD](./docs/PRD.md) — Problem statement, users, and scope
- [Architecture](./docs/ARCHITECTURE.md) — System overview and service boundaries
- [Data Model](./docs/DATA_MODEL.md) — SQLite schema and seeded shop roster
- [Shift Fill Rules](./docs/SHIFT_FILL_RULES.md) — Eligibility, ranking, and offer lifecycle
- [Actions Schema](./docs/ACTIONS_SCHEMA.md) — Transcript-to-action contract
- [UI & UX](./docs/UI_UX.md) — Worker and owner screen flows
- [Tech Stack](./docs/TECH_STACK.md) — Framework, speech providers, and runtime choices
- [Failure Modes](./docs/FAILURE_MODES.md) — Concurrency, idempotency, and recovery rules
- [Measurement Plan](./docs/MEASUREMENT_PLAN.md) — Evaluation criteria and smoke-test protocol
- [Build Plan](./docs/BUILD_PLAN.md) — Implementation milestones
- [Submission](./docs/SUBMISSION.md) — Delivery checklist and demo script
