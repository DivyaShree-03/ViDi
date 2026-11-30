# Worker and owner experience

**Decision key.** DECIDED means required by the project. DEFAULT means a proposed choice the team can use now. OPEN means evidence or an owner decision is still needed. A section label applies to its whole section unless a row says otherwise.

## DECIDED • One mic, two jobs

The worker screen answers “What do I need to report or answer?” The owner screen answers “Who is covering this shift, and what still needs me?” Speech is the main input. Make the current user, shop, chosen language and local date visible before recording. Use a large labeled mic button that starts on one press and stops on the next. Avoid requiring someone to hold their thumb down while speaking.

## DEFAULT • Worker screen, in order

1. Header shows the signed-in demo identity, Tamil/Hindi selector and “Demo shop”. A separate session for each worker prevents an owner tab from changing a worker's identity.
2. Show today's assigned shift, time and task. An unassigned worker still sees an addressed offer. “No assignment” and “absent” have different meanings.
3. Below the mic show a short example in the chosen language. Ravi can say “இன்னிக்கு காலை ஷிப்டுக்கு வர முடியாது.” Show a recording indicator, elapsed time, Stop and Cancel. After Stop show “Checking what you said.”
4. Display the interpreted action, full date, time and shift in large text. Read back “நவம்பர் 30 காலை ஷிப்டுக்கு வர முடியாதுன்னு பதிவு செய்யலாமா?” Let Ravi confirm, change or cancel by voice or touch. Nothing is saved yet. If only one field is unclear, ask about that field.
5. After confirmation, show the saved receipt with the shift, time and result. A pending overtime receipt says “Sent for review”. An accepted offer receipt says “You are covering this shift”. Arrival still needs its own check-in.

## DEFAULT • Owner screen and offer screen

The owner selects a date and sees separate counts for reported absences, covered absences, open positions and pending claims. Under each open position show the role, time, pending candidate when applicable, and whether the owner needs to intervene. An unanswered offer stays open. Use names and text labels alongside any colour.

The owner presses the mic and asks “இன்னிக்கு காலை ஷிப்டுக்கு யார் வராங்க?” Show the dated brief, timestamp and Play/Replay. For the canonical story, the spoken meaning is “Ravi reported absent. Meena accepted the morning welding shift. No position is open.” Show claims only when relevant. A replacement sees their offer, job, time, expiry, Accept and Decline. Read it aloud on request. A vague yes outside an active prompt asks what the person wants to do.

## DEFAULT • States a builder must display

| State | What the user sees and can do |
|---|---|
| Idle / recording | Labeled mic, visible language, clear stop and cancel. |
| Transcribing / checking | Progress text and cancel; no duplicate submissions. |
| Clarifying / awaiting confirmation | One short local-language question; reply, retry, change or cancel. |
| Saving / saved | Pending label until a receipt arrives. Reload retrieves the committed outcome. |
| Error / uncertain save | Explain the affected step. Retry transcription or check receipt before another write. |
| Pending / expired offer | Show remaining time or expired label. Disable acceptance after expiry and refresh. |
| No mic / no audio output | Show permission help plus touch controls or contact-owner route. Preserve visible brief. |
| Missing provider key | Load both demo views, label the unavailable capability, keep sample roster visible. |

## DEFAULT • Language and accessibility checks

Use native Tamil labels such as “பேசுங்கள்” (speak) and “மீண்டும் கேட்க” (listen again). A Hindi clarification can be “आज की शिफ्ट या कल की?” Ask a fluent speaker to check naturalness in both languages. Preserve code-mixed shop words like “morning shift”. Show readable scripts, generous tap targets, keyboard focus, textual status and screen-reader announcements. Keep a visible stop control for playback. Do not autoplay a private absence report across the shop. GIGW's accessibility material informs these interaction choices. [GIGW](https://guidelines.india.gov.in/)

## OPEN • Pilot observation

Can workers understand the read-back and correct it in actual shop noise? Can an owner distinguish “offered”, “accepted” and “arrived” without coaching? Watch each person use the screen and record the first point where they need help.
