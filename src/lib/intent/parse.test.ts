import test from "node:test";
import assert from "node:assert/strict";
import { interpretRaviTranscript, SAMPLE_TRANSCRIPT } from "./parse";

test("interprets sample Tanglish transcript as cannot_come", () => {
  const res = interpretRaviTranscript(SAMPLE_TRANSCRIPT);
  assert.equal(res.polarity, "cannot_come");
  assert.equal(res.action, "report_absence");
  assert.equal(res.serviceDate, "2026-11-30");
  assert.equal(res.shiftId, "S01");
});

test("interprets Tamil script negative phrases as cannot_come", () => {
  const cases = [
    "இன்னிக்கு காலை ஷிப்டுக்கு வர முடியாது",
    "நாளைக்கு காலை ஷிப்ட் வர முடியல",
    "நான் வரமாட்டேன்",
    "இன்று லீவு வேண்டும்",
  ];
  for (const text of cases) {
    const res = interpretRaviTranscript(text);
    assert.equal(res.polarity, "cannot_come", `Expected cannot_come for: ${text}`);
    assert.equal(res.action, "report_absence");
  }
});

test("interprets Tamil and Tanglish positive phrases as can_come (never absence)", () => {
  const cases = [
    "நாளைக்கு காலை ஷிப்டுக்கு வர முடியும்",
    "நான் காலை ஷிப்டுக்கு வரேன்",
    "naalaiku kalai shift ku varuven",
    "iniki morning shift vara mudiyum",
  ];
  for (const text of cases) {
    const res = interpretRaviTranscript(text);
    assert.equal(res.polarity, "can_come", `Expected can_come for: ${text}`);
    assert.equal(res.action, "availability_only");
  }
});

test("routes unclear or conflicting transcripts to clarification", () => {
  const cases = [
    "",
    "காலை ஷிப்ட்",
    "வர முடியுமா தெரியல",
    "வர முடியும் வர முடியாது",
    "hello testing microphone",
  ];
  for (const text of cases) {
    const res = interpretRaviTranscript(text);
    assert.equal(res.polarity, "unclear", `Expected unclear for: ${text}`);
    assert.equal(res.action, "clarify");
  }
});
