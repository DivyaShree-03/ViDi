import test from "node:test";
import assert from "node:assert/strict";
import { openDatabase, confirmRaviAbsence } from "./db";
import {
  getOwnerDashboardState,
  getReplacementWorkerState,
  reconcileOpenFillRequests,
  replyToOffer,
} from "./coverage";

test("Ravi absence immediately offers Morning welding to Meena first and updates Owner view", () => {
  const db = openDatabase(":memory:");

  const abs = confirmRaviAbsence(db, {
    operationId: "OP-ABS-1",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
    expectedRevision: 1,
  });
  assert.equal(abs.ok, true);

  const owner = getOwnerDashboardState(db);
  assert.deepEqual(owner.counts, { absences: 1, covered: 0, openShifts: 1 });
  const s01 = owner.shifts.find((s) => s.shiftId === "S01")!;
  assert.equal(s01.statusHeadline, "Morning welding shift open, waiting for Meena.");
  assert.equal(s01.offers.length, 1);
  assert.equal(s01.offers[0].candidateId, "W02");
  assert.equal(s01.offers[0].state, "pending");

  const meena = getReplacementWorkerState(db, "meena")!;
  assert.ok(meena.pendingOffer);
  assert.equal(meena.pendingOffer.shiftLabel, "Morning welding");
  assert.equal(meena.pendingOffer.dateDisplay, "Nov 30, 2026");
  assert.equal(meena.pendingOffer.timeRangeLabel, "8:00 AM – 12:00 PM");

  // Only one person has an active offer at a time
  const arjun = getReplacementWorkerState(db, "arjun")!;
  assert.equal(arjun.pendingOffer, null);
});

test("reconcileOpenFillRequests upgrades an already-open Chunk 1 'searching' fill request", () => {
  const db = openDatabase(":memory:");

  // Simulate Chunk 1 state where Ravi reported absent and fill_request is still 'searching' with 0 offers
  db.exec("BEGIN IMMEDIATE");
  db.prepare(`
    INSERT INTO attendance (worker_id, shift_id, status, recorded_at, operation_id)
    VALUES ('W01', 'S01', 'absent', '2026-11-30T06:30:00+05:30', 'OP-LEGACY-1')
  `).run();
  db.prepare(`
    UPDATE shifts SET assigned_worker_id = NULL, revision = 2 WHERE shift_id = 'S01'
  `).run();
  db.prepare(`
    INSERT INTO fill_requests (request_id, shift_id, absent_worker_id, state, opened_at)
    VALUES ('REQ-LEGACY', 'S01', 'W01', 'searching', '2026-11-30T06:30:00+05:30')
  `).run();
  db.exec("COMMIT");

  // Opening owner screen reconciles and offers to Meena using the existing fill request
  const owner = getOwnerDashboardState(db);
  const s01 = owner.shifts.find((s) => s.shiftId === "S01")!;
  assert.equal(s01.fillRequest?.requestId, "REQ-LEGACY");
  assert.equal(s01.statusHeadline, "Morning welding shift open, waiting for Meena.");

  const meena = getReplacementWorkerState(db, "meena")!;
  assert.equal(meena.pendingOffer?.requestId, "REQ-LEGACY");
});

test("tie on approved overtime picks lower worker ID (Meena W02 before Arjun W03)", () => {
  const db = openDatabase(":memory:");
  db.prepare("UPDATE workers SET prior_ot_minutes = 0 WHERE worker_id = 'W03'").run();

  confirmRaviAbsence(db, {
    operationId: "OP-TIE-1",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
  });

  const meena = getReplacementWorkerState(db, "meena")!;
  assert.equal(meena.pendingOffer?.candidateId, "W02");
});

test("Meena accepting covers Morning welding, keeps Ravi absence at 1, drops open shifts to 0", () => {
  const db = openDatabase(":memory:");
  confirmRaviAbsence(db, {
    operationId: "OP-ABS-ACCEPT",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
  });

  const meenaBefore = getReplacementWorkerState(db, "meena")!;
  const offerId = meenaBefore.pendingOffer!.offerId;

  const reply = replyToOffer(db, {
    offerId,
    workerId: "W02",
    decision: "accept",
    operationId: "OP-MEENA-ACCEPT",
  });
  assert.equal(reply.ok, true);

  const owner = getOwnerDashboardState(db);
  assert.deepEqual(owner.counts, { absences: 1, covered: 1, openShifts: 0 });
  const s01 = owner.shifts.find((s) => s.shiftId === "S01")!;
  assert.equal(s01.assignedWorkerId, "W02");
  assert.equal(s01.statusHeadline, "Meena is covering morning welding.");

  const meenaAfter = getReplacementWorkerState(db, "meena")!;
  assert.equal(meenaAfter.pendingOffer, null);
  assert.equal(meenaAfter.coveringShift?.label, "Morning welding");

  // Meena's acceptance does not mark her attendance present (arrival is separate)
  const meenaAttendance = db
    .prepare("SELECT * FROM attendance WHERE worker_id = 'W02' AND shift_id = 'S01'")
    .get();
  assert.equal(meenaAttendance, undefined);
});

test("Meena declining offers Arjun while gap stays visible; Arjun declining marks still needs cover", () => {
  const db = openDatabase(":memory:");
  confirmRaviAbsence(db, {
    operationId: "OP-ABS-DECLINE",
    transcript: "iniki kalai shiftuk varamudiyaathu",
    source: "sample",
  });

  const meenaOfferId = getReplacementWorkerState(db, "meena")!.pendingOffer!.offerId;
  const meenaDecline = replyToOffer(db, {
    offerId: meenaOfferId,
    workerId: "W02",
    decision: "decline",
    operationId: "OP-MEENA-DECLINE",
  });
  assert.equal(meenaDecline.ok, true);
  if (meenaDecline.ok) {
    assert.equal(meenaDecline.nextOfferCandidateName, "Arjun");
  }

  // Owner sees waiting for Arjun and gap still open
  const ownerMid = getOwnerDashboardState(db);
  assert.deepEqual(ownerMid.counts, { absences: 1, covered: 0, openShifts: 1 });
  const s01Mid = ownerMid.shifts.find((s) => s.shiftId === "S01")!;
  assert.equal(s01Mid.statusHeadline, "Morning welding shift open, waiting for Arjun.");

  // Exactly one active offer (Arjun)
  const pendingCountMid = db
    .prepare("SELECT COUNT(*) AS count FROM offers WHERE state = 'pending'")
    .get() as { count: number };
  assert.equal(pendingCountMid.count, 1);

  const arjunOfferId = getReplacementWorkerState(db, "arjun")!.pendingOffer!.offerId;
  const arjunDecline = replyToOffer(db, {
    offerId: arjunOfferId,
    workerId: "W03",
    decision: "decline",
    operationId: "OP-ARJUN-DECLINE",
  });
  assert.equal(arjunDecline.ok, true);
  if (arjunDecline.ok) {
    assert.equal(arjunDecline.nextOfferCandidateName, null);
  }

  // Both declined -> "Morning welding still needs cover." and 0 pending offers
  const ownerEnd = getOwnerDashboardState(db);
  assert.deepEqual(ownerEnd.counts, { absences: 1, covered: 0, openShifts: 1 });
  const s01End = ownerEnd.shifts.find((s) => s.shiftId === "S01")!;
  assert.equal(s01End.statusHeadline, "Morning welding still needs cover.");
  assert.equal(s01End.fillRequest?.state, "needs_owner");

  const pendingCountEnd = db
    .prepare("SELECT COUNT(*) AS count FROM offers WHERE state = 'pending'")
    .get() as { count: number };
  assert.equal(pendingCountEnd.count, 0);

  // Reconcile is a safe no-op after needs_owner
  reconcileOpenFillRequests(db);
  assert.equal(getOwnerDashboardState(db).counts.openShifts, 1);
});
