import test from "node:test";
import assert from "node:assert/strict";
import {
  openDatabase,
  getRaviWorkerState,
  confirmRaviAbsence,
  resetDemoDatabase,
  recordSmokeTrial,
  listSmokeTrials,
  markSmokeTrialSwitchedToSample,
  clearSmokeTrials,
} from "./db";

test("first-run seed creates Ravi and Morning welding shift on Nov 30, 2026", () => {
  const db = openDatabase(":memory:");
  const state = getRaviWorkerState(db);

  assert.equal(state.demoDate, "2026-11-30");
  assert.equal(state.worker.workerId, "W01");
  assert.equal(state.worker.displayName, "Ravi");
  assert.equal(state.shift.shiftId, "S01");
  assert.equal(state.shift.label, "Morning welding");
  assert.equal(state.shift.serviceDate, "2026-11-30");
  assert.equal(state.shift.timeRangeLabel, "8:00 AM – 12:00 PM");
  assert.equal(state.shift.isAssignedToRavi, true);
  assert.equal(state.shift.isOpenForCover, false);
  assert.equal(state.counts.absences, 0);
  assert.equal(state.counts.openShifts, 0);
  assert.equal(state.receipt, null);
});

test("confirmRaviAbsence atomically saves absence, opens shift, and persists receipt", () => {
  const db = openDatabase(":memory:");

  const result = confirmRaviAbsence(db, {
    operationId: "OP-TEST-1",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
    expectedRevision: 1,
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(result.alreadyRecorded, false);
  assert.equal(result.receipt.operationId, "OP-TEST-1");
  assert.equal(result.receipt.serviceDate, "2026-11-30");
  assert.equal(result.receipt.shiftLabel, "Morning welding");
  assert.equal(result.receipt.shiftStatus, "open_for_cover");

  const persisted = getRaviWorkerState(db);
  assert.equal(persisted.shift.isAssignedToRavi, false);
  assert.equal(persisted.shift.isOpenForCover, true);
  assert.equal(persisted.shift.assignedWorkerId, null);
  assert.equal(persisted.shift.revision, 2);
  assert.equal(persisted.attendance?.status, "absent");
  assert.equal(persisted.fillRequest?.state, "offered");
  assert.equal(persisted.counts.absences, 1);
  assert.equal(persisted.counts.openShifts, 1);
  assert.equal(persisted.receipt?.operationId, "OP-TEST-1");
});

test("duplicate confirmation or second tab returns existing receipt without creating duplicate rows", () => {
  const db = openDatabase(":memory:");

  const first = confirmRaviAbsence(db, {
    operationId: "OP-FIRST",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
    expectedRevision: 1,
  });
  assert.equal(first.ok, true);

  // Same operationId retry
  const retry = confirmRaviAbsence(db, {
    operationId: "OP-FIRST",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
    expectedRevision: 1,
  });
  assert.equal(retry.ok, true);
  if (retry.ok) {
    assert.equal(retry.alreadyRecorded, true);
    assert.equal(retry.receipt.operationId, "OP-FIRST");
  }

  // Different operationId from second tab after already confirmed
  const secondTab = confirmRaviAbsence(db, {
    operationId: "OP-SECOND-TAB",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
  });
  assert.equal(secondTab.ok, true);
  if (secondTab.ok) {
    assert.equal(secondTab.alreadyRecorded, true);
    assert.equal(secondTab.receipt.operationId, "OP-FIRST");
  }

  const state = getRaviWorkerState(db);
  assert.equal(state.counts.absences, 1);
  assert.equal(state.counts.openShifts, 1);
});

test("revision mismatch leaves shift assigned and saves no absence", () => {
  const db = openDatabase(":memory:");

  const result = confirmRaviAbsence(db, {
    operationId: "OP-BAD-REV",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
    expectedRevision: 99,
  });

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.code, "REVISION_CONFLICT");
  }

  const state = getRaviWorkerState(db);
  assert.equal(state.shift.isAssignedToRavi, true);
  assert.equal(state.counts.absences, 0);
  assert.equal(state.counts.openShifts, 0);
});

test("resetDemoDatabase restores Ravi's initial assigned shift", () => {
  const db = openDatabase(":memory:");
  confirmRaviAbsence(db, {
    operationId: "OP-RESET-TEST",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
  });
  assert.equal(getRaviWorkerState(db).counts.absences, 1);

  const resetState = resetDemoDatabase(db);
  assert.equal(resetState.shift.isAssignedToRavi, true);
  assert.equal(resetState.counts.absences, 0);
  assert.equal(resetState.counts.openShifts, 0);
  assert.equal(resetState.receipt, null);
});

test("smoke trials track quiet vs noisy counts, reversals, unclear, and sample fallback", () => {
  const db = openDatabase(":memory:");

  const t1 = recordSmokeTrial(db, {
    speakerLabel: "Speaker 1",
    setting: "quiet",
    intended: "cannot_come",
    transcript: "இன்னிக்கு காலை ஷிப்டுக்கு வர முடியாது",
    detectedPolarity: "cannot_come",
    provider: "sarvam",
  });
  assert.equal(t1.outcome, "correct");

  const t2 = recordSmokeTrial(db, {
    speakerLabel: "Speaker 1",
    setting: "noisy",
    intended: "cannot_come",
    transcript: "இன்னிக்கு காலை ஷிப்டுக்கு வர முடியும்",
    detectedPolarity: "can_come",
    provider: "sarvam",
  });
  assert.equal(t2.outcome, "reversed");

  const t3 = recordSmokeTrial(db, {
    speakerLabel: "Speaker 2",
    setting: "noisy",
    intended: "can_come",
    transcript: "காலை ஷிப்ட்",
    detectedPolarity: "unclear",
    provider: "sarvam",
  });
  assert.equal(t3.outcome, "unclear");

  const t4 = recordSmokeTrial(db, {
    speakerLabel: "Speaker 3",
    setting: "noisy",
    intended: "cannot_come",
    transcript: null,
    detectedPolarity: "failed",
    provider: "sarvam",
    errorMessage: "Timeout",
  });
  assert.equal(t4.outcome, "failed");
  markSmokeTrialSwitchedToSample(db, t4.trialId);

  const trials = listSmokeTrials(db);
  assert.equal(trials.length, 4);
  assert.equal(trials[3].switchedToSample, true);

  clearSmokeTrials(db);
  assert.equal(listSmokeTrials(db).length, 0);
});
