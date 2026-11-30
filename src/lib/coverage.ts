import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { DEMO_NOW_ISO, DEMO_SHOP_ID, DEMO_SHOP_NAME, DEMO_TODAY_DATE } from "./clock";
import type {
  CandidateOfferSummary,
  OfferReplyReceipt,
  OwnerDashboardState,
  OwnerRosterWorker,
  OwnerShiftRow,
  ReplacementWorkerState,
} from "./types";

const MAX_OFFERS_PER_REQUEST = 3;
const OFFER_TTL_MS = 5 * 60 * 1000;

interface ShiftRow {
  shift_id: string;
  shop_id: string;
  label: string;
  service_date: string;
  starts_at: string;
  ends_at: string;
  required_skill: string;
  original_worker_id: string;
  assigned_worker_id: string | null;
  revision: number;
}

interface FillRequestRow {
  request_id: string;
  shift_id: string;
  absent_worker_id: string;
  state: "searching" | "offered" | "filled" | "needs_owner";
  opened_at: string;
  accepted_worker_id: string | null;
  closed_at: string | null;
}

interface WorkerRow {
  worker_id: string;
  shop_id: string;
  display_name: string;
  language: string;
  active: number;
  skills: string;
  prior_ot_minutes: number;
  balance_week_start: string;
}

interface OfferRow {
  offer_id: string;
  request_id: string;
  candidate_id: string;
  order_number: number;
  offered_at: string;
  expires_at: string;
  answered_at: string | null;
  state: "pending" | "accepted" | "declined" | "expired" | "invalidated";
}

function parseIsoMs(iso: string): number {
  return Date.parse(iso);
}

/**
 * Intervals touching only at an endpoint do not overlap.
 */
export function intervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a0 = parseIsoMs(startA);
  const a1 = parseIsoMs(endA);
  const b0 = parseIsoMs(startB);
  const b1 = parseIsoMs(endB);
  return a0 < b1 && b0 < a1;
}

function computeRemainingInterval(
  shift: Pick<ShiftRow, "starts_at" | "ends_at">,
  nowIso: string
): { start: string; end: string } {
  const nowMs = parseIsoMs(nowIso);
  const startMs = parseIsoMs(shift.starts_at);
  return {
    start: nowMs > startMs ? nowIso : shift.starts_at,
    end: shift.ends_at,
  };
}

function formatShiftTimeRange(shiftId: string, startsAt: string, endsAt: string): string {
  if (shiftId === "S01") return "8:00 AM – 12:00 PM";
  if (shiftId === "S02") return "9:00 AM – 11:00 AM";
  const fmt = (iso: string) => {
    const match = iso.match(/T(\d{2}):(\d{2})/);
    if (!match) return iso;
    const h = Number(match[1]);
    const m = match[2];
    const period = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${m} ${period}`;
  };
  return `${fmt(startsAt)} – ${fmt(endsAt)}`;
}

function computeOfferExpiryIso(nowIso: string, shiftEndsAt: string): string {
  const nowMs = parseIsoMs(nowIso);
  const endMs = parseIsoMs(shiftEndsAt);
  const targetMs = Math.min(nowMs + OFFER_TTL_MS, endMs);
  // Format in +05:30 IST to match stored timestamps consistently
  const istOffsetMs = 330 * 60 * 1000;
  const d = new Date(targetMs + istOffsetMs);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mi = String(d.getUTCMinutes()).padStart(2, "0");
  const ss = String(d.getUTCSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+05:30`;
}

function parseSkills(skillsJson: string): string[] {
  try {
    const parsed = JSON.parse(skillsJson) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  } catch {
    return [];
  }
}

export function isWorkerEligibleForShift(
  db: DatabaseSync,
  worker: WorkerRow,
  shift: ShiftRow,
  absentWorkerId: string,
  nowIso: string,
  ignoreOfferId?: string
): boolean {
  if (worker.active !== 1) return false;
  if (worker.shop_id !== shift.shop_id) return false;
  if (worker.worker_id === absentWorkerId) return false;

  const remaining = computeRemainingInterval(shift, nowIso);
  if (parseIsoMs(remaining.start) >= parseIsoMs(remaining.end)) return false;

  // Exact required skill check
  const required = shift.required_skill.trim().toLowerCase();
  const workerSkills = parseSkills(worker.skills);
  if (!workerSkills.includes(required)) return false;

  // Explicit availability must cover the entire remaining interval
  const availRows = db
    .prepare("SELECT available_from, available_until FROM availability WHERE worker_id = ?")
    .all(worker.worker_id) as Array<{ available_from: string; available_until: string }>;

  const hasFullAvailability = availRows.some(
    (a) =>
      parseIsoMs(a.available_from) <= parseIsoMs(remaining.start) &&
      parseIsoMs(a.available_until) >= parseIsoMs(remaining.end)
  );
  if (!hasFullAvailability) return false;

  // Exclude anyone marked absent on this shift or any overlapping shift
  const absentShifts = db
    .prepare(`
      SELECT s.shift_id, s.starts_at, s.ends_at
      FROM attendance a
      JOIN shifts s ON s.shift_id = a.shift_id
      WHERE a.worker_id = ? AND a.status = 'absent'
    `)
    .all(worker.worker_id) as Array<{ shift_id: string; starts_at: string; ends_at: string }>;

  if (
    absentShifts.some(
      (s) =>
        s.shift_id === shift.shift_id ||
        intervalsOverlap(remaining.start, remaining.end, s.starts_at, s.ends_at)
    )
  ) {
    return false;
  }

  // Exclude anyone with an overlapping current shift assignment
  const assignedShifts = db
    .prepare(`
      SELECT shift_id, starts_at, ends_at
      FROM shifts
      WHERE assigned_worker_id = ? AND shift_id != ?
    `)
    .all(worker.worker_id, shift.shift_id) as Array<{
    shift_id: string;
    starts_at: string;
    ends_at: string;
  }>;

  if (
    assignedShifts.some((s) =>
      intervalsOverlap(remaining.start, remaining.end, s.starts_at, s.ends_at)
    )
  ) {
    return false;
  }

  // Exclude anyone with an overlapping pending offer on another shift
  const pendingOffers = db
    .prepare(`
      SELECT o.offer_id, s.starts_at, s.ends_at
      FROM offers o
      JOIN fill_requests fr ON fr.request_id = o.request_id
      JOIN shifts s ON s.shift_id = fr.shift_id
      WHERE o.candidate_id = ? AND o.state = 'pending'
    `)
    .all(worker.worker_id) as Array<{
    offer_id: string;
    starts_at: string;
    ends_at: string;
  }>;

  if (
    pendingOffers.some(
      (o) =>
        o.offer_id !== ignoreOfferId &&
        intervalsOverlap(remaining.start, remaining.end, o.starts_at, o.ends_at)
    )
  ) {
    return false;
  }

  return true;
}

export function findEligibleCandidates(
  db: DatabaseSync,
  request: FillRequestRow,
  shift: ShiftRow,
  nowIso: string
): WorkerRow[] {
  const workers = db
    .prepare(`
      SELECT worker_id, shop_id, display_name, language, active, skills, prior_ot_minutes, balance_week_start
      FROM workers
      WHERE shop_id = ? AND active = 1 AND balance_week_start = ?
    `)
    .all(shift.shop_id, shift.service_date) as unknown as WorkerRow[];

  const priorOffered = db
    .prepare("SELECT candidate_id FROM offers WHERE request_id = ?")
    .all(request.request_id) as Array<{ candidate_id: string }>;
  const offeredSet = new Set(priorOffered.map((r) => r.candidate_id));

  const eligible = workers.filter(
    (w) =>
      !offeredSet.has(w.worker_id) &&
      isWorkerEligibleForShift(db, w, shift, request.absent_worker_id, nowIso)
  );

  // Rank by fewest approved overtime minutes, then lower worker ID
  eligible.sort((a, b) => {
    if (a.prior_ot_minutes !== b.prior_ot_minutes) {
      return a.prior_ot_minutes - b.prior_ot_minutes;
    }
    return a.worker_id.localeCompare(b.worker_id);
  });

  return eligible;
}

/**
 * Must be called inside an active BEGIN IMMEDIATE transaction.
 */
export function dispatchNextOfferForRequestTx(
  db: DatabaseSync,
  requestId: string,
  nowIso: string = DEMO_NOW_ISO
): OfferRow | null {
  const request = db
    .prepare("SELECT * FROM fill_requests WHERE request_id = ?")
    .get(requestId) as FillRequestRow | undefined;

  if (!request || (request.state !== "searching" && request.state !== "offered")) {
    return null;
  }

  const shift = db
    .prepare("SELECT * FROM shifts WHERE shift_id = ?")
    .get(request.shift_id) as ShiftRow | undefined;

  if (!shift || shift.assigned_worker_id !== null) {
    return null;
  }

  // If there is already a live pending offer on this request, keep it (one at a time)
  const existingPending = db
    .prepare("SELECT * FROM offers WHERE request_id = ? AND state = 'pending'")
    .get(requestId) as OfferRow | undefined;

  if (existingPending) {
    if (request.state !== "offered") {
      db.prepare("UPDATE fill_requests SET state = 'offered' WHERE request_id = ?").run(
        requestId
      );
    }
    return existingPending;
  }

  const offerCountRow = db
    .prepare("SELECT COUNT(*) AS count FROM offers WHERE request_id = ?")
    .get(requestId) as { count: number };

  if (offerCountRow.count >= MAX_OFFERS_PER_REQUEST) {
    db.prepare("UPDATE fill_requests SET state = 'needs_owner' WHERE request_id = ?").run(
      requestId
    );
    return null;
  }

  const candidates = findEligibleCandidates(db, request, shift, nowIso);
  if (candidates.length === 0) {
    db.prepare("UPDATE fill_requests SET state = 'needs_owner' WHERE request_id = ?").run(
      requestId
    );
    return null;
  }

  const nextCandidate = candidates[0];
  const offerId = `OFF-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const orderNumber = offerCountRow.count + 1;
  const expiresAt = computeOfferExpiryIso(nowIso, shift.ends_at);

  db.prepare(`
    INSERT INTO offers (offer_id, request_id, candidate_id, order_number, offered_at, expires_at, state)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')
  `).run(offerId, requestId, nextCandidate.worker_id, orderNumber, nowIso, expiresAt);

  db.prepare("UPDATE fill_requests SET state = 'offered' WHERE request_id = ?").run(
    requestId
  );

  return db
    .prepare("SELECT * FROM offers WHERE offer_id = ?")
    .get(offerId) as unknown as OfferRow;
}

/**
 * Reconciles open fill requests (for instance, a fill request created before
 * Chunk 2 was added) and expires any past-deadline pending offers.
 */
export function reconcileOpenFillRequests(
  db: DatabaseSync,
  nowIso: string = DEMO_NOW_ISO
): void {
  const needsWork = db
    .prepare(`
      SELECT request_id
      FROM fill_requests
      WHERE state = 'searching'
         OR EXISTS (
           SELECT 1 FROM offers o
           WHERE o.request_id = fill_requests.request_id
             AND o.state = 'pending'
             AND o.expires_at <= ?
         )
    `)
    .all(nowIso) as Array<{ request_id: string }>;

  if (needsWork.length === 0) return;

  db.exec("BEGIN IMMEDIATE");
  try {
    // Expire any stale pending offers
    const expiredOffers = db
      .prepare(`
        SELECT offer_id, request_id
        FROM offers
        WHERE state = 'pending' AND expires_at <= ?
      `)
      .all(nowIso) as Array<{ offer_id: string; request_id: string }>;

    for (const exp of expiredOffers) {
      db.prepare(`
        UPDATE offers
        SET state = 'expired', answered_at = ?
        WHERE offer_id = ? AND state = 'pending'
      `).run(nowIso, exp.offer_id);
    }

    const searchingRequests = db
      .prepare("SELECT request_id FROM fill_requests WHERE state IN ('searching', 'offered')")
      .all() as Array<{ request_id: string }>;

    for (const req of searchingRequests) {
      dispatchNextOfferForRequestTx(db, req.request_id, nowIso);
    }

    db.exec("COMMIT");
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }
}

export interface ReplyToOfferInput {
  offerId: string;
  workerId: string;
  decision: "accept" | "decline";
  operationId: string;
}

export type ReplyToOfferResult =
  | {
      ok: true;
      alreadyRecorded: boolean;
      receipt: OfferReplyReceipt;
      nextOfferCandidateName: string | null;
      workerState: ReplacementWorkerState;
    }
  | {
      ok: false;
      code:
        | "NOT_FOUND"
        | "NOT_YOUR_OFFER"
        | "OFFER_NOT_PENDING"
        | "OFFER_EXPIRED"
        | "SHIFT_ALREADY_FILLED"
        | "NOT_ELIGIBLE"
        | "DUPLICATE_OPERATION_MISMATCH";
      message: string;
      workerState: ReplacementWorkerState | null;
    };

export function resolveWorkerId(workerIdOrSlug: string): string | null {
  const key = workerIdOrSlug.trim().toLowerCase();
  const map: Record<string, string> = {
    w01: "W01",
    ravi: "W01",
    w02: "W02",
    meena: "W02",
    w03: "W03",
    arjun: "W03",
    w04: "W04",
    selvi: "W04",
    w05: "W05",
    raju: "W05",
  };
  return map[key] ?? null;
}

export function replyToOffer(
  db: DatabaseSync,
  input: ReplyToOfferInput,
  nowIso: string = DEMO_NOW_ISO
): ReplyToOfferResult {
  const expectedKind = input.decision === "accept" ? "accept_offer" : "decline_offer";

  db.exec("BEGIN IMMEDIATE");
  try {
    // 1. Idempotency check
    const existingOp = db
      .prepare("SELECT kind, target_id, actor_id, receipt FROM operations WHERE operation_id = ?")
      .get(input.operationId) as
      | { kind: string; target_id: string; actor_id: string; receipt: string }
      | undefined;

    if (existingOp) {
      if (
        existingOp.kind !== expectedKind ||
        existingOp.target_id !== input.offerId ||
        existingOp.actor_id !== input.workerId
      ) {
        db.exec("ROLLBACK");
        return {
          ok: false,
          code: "DUPLICATE_OPERATION_MISMATCH",
          message: "Operation ID was already used for a different action.",
          workerState: getReplacementWorkerState(db, input.workerId),
        };
      }
      db.exec("COMMIT");
      return {
        ok: true,
        alreadyRecorded: true,
        receipt: JSON.parse(existingOp.receipt) as OfferReplyReceipt,
        nextOfferCandidateName: null,
        workerState: getReplacementWorkerState(db, input.workerId)!,
      };
    }

    const offer = db
      .prepare("SELECT * FROM offers WHERE offer_id = ?")
      .get(input.offerId) as OfferRow | undefined;

    if (!offer) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        code: "NOT_FOUND",
        message: "Offer not found.",
        workerState: getReplacementWorkerState(db, input.workerId),
      };
    }

    if (offer.candidate_id !== input.workerId) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        code: "NOT_YOUR_OFFER",
        message: "This offer belongs to a different worker.",
        workerState: getReplacementWorkerState(db, input.workerId),
      };
    }

    if (offer.state !== "pending") {
      db.exec("ROLLBACK");
      return {
        ok: false,
        code: "OFFER_NOT_PENDING",
        message: `This offer has already been ${offer.state}.`,
        workerState: getReplacementWorkerState(db, input.workerId),
      };
    }

    if (parseIsoMs(offer.expires_at) <= parseIsoMs(nowIso)) {
      db.prepare(`
        UPDATE offers SET state = 'expired', answered_at = ?
        WHERE offer_id = ? AND state = 'pending'
      `).run(nowIso, offer.offer_id);
      dispatchNextOfferForRequestTx(db, offer.request_id, nowIso);
      db.exec("COMMIT");
      return {
        ok: false,
        code: "OFFER_EXPIRED",
        message: "This offer expired before your reply.",
        workerState: getReplacementWorkerState(db, input.workerId),
      };
    }

    const request = db
      .prepare("SELECT * FROM fill_requests WHERE request_id = ?")
      .get(offer.request_id) as unknown as FillRequestRow;

    const shift = db
      .prepare("SELECT * FROM shifts WHERE shift_id = ?")
      .get(request.shift_id) as unknown as ShiftRow;

    const worker = db
      .prepare("SELECT * FROM workers WHERE worker_id = ?")
      .get(input.workerId) as unknown as WorkerRow;

    if (shift.assigned_worker_id !== null || (request.state !== "offered" && request.state !== "searching")) {
      db.prepare(`
        UPDATE offers SET state = 'invalidated', answered_at = ?
        WHERE offer_id = ? AND state = 'pending'
      `).run(nowIso, offer.offer_id);
      db.exec("COMMIT");
      return {
        ok: false,
        code: "SHIFT_ALREADY_FILLED",
        message: "This shift is no longer open for cover.",
        workerState: getReplacementWorkerState(db, input.workerId),
      };
    }

    const receipt: OfferReplyReceipt = {
      operationId: input.operationId,
      offerId: offer.offer_id,
      requestId: request.request_id,
      workerId: worker.worker_id,
      workerName: worker.display_name,
      shiftId: shift.shift_id,
      shiftLabel: shift.label,
      serviceDate: shift.service_date,
      dateDisplay: "Nov 30, 2026",
      timeRange: formatShiftTimeRange(shift.shift_id, shift.starts_at, shift.ends_at),
      decision: input.decision === "accept" ? "accepted" : "declined",
      answeredAt: nowIso,
    };

    if (input.decision === "accept") {
      // Re-verify eligibility right before assigning
      if (!isWorkerEligibleForShift(db, worker, shift, request.absent_worker_id, nowIso, offer.offer_id)) {
        db.prepare(`
          UPDATE offers SET state = 'invalidated', answered_at = ?
          WHERE offer_id = ? AND state = 'pending'
        `).run(nowIso, offer.offer_id);
        dispatchNextOfferForRequestTx(db, request.request_id, nowIso);
        db.exec("COMMIT");
        return {
          ok: false,
          code: "NOT_ELIGIBLE",
          message: "You are no longer eligible for this shift (schedule or skill changed).",
          workerState: getReplacementWorkerState(db, input.workerId),
        };
      }

      const offerUpd = db
        .prepare(`
          UPDATE offers SET state = 'accepted', answered_at = ?
          WHERE offer_id = ? AND state = 'pending'
        `)
        .run(nowIso, offer.offer_id);
      if (offerUpd.changes !== 1) {
        throw new Error("Offer state changed concurrently.");
      }

      const shiftUpd = db
        .prepare(`
          UPDATE shifts
          SET assigned_worker_id = ?, revision = revision + 1
          WHERE shift_id = ? AND assigned_worker_id IS NULL AND revision = ?
        `)
        .run(worker.worker_id, shift.shift_id, shift.revision);
      if (shiftUpd.changes !== 1) {
        throw new Error("Shift assignment changed concurrently.");
      }

      db.prepare(`
        UPDATE fill_requests
        SET state = 'filled', accepted_worker_id = ?, closed_at = ?
        WHERE request_id = ?
      `).run(worker.worker_id, nowIso, request.request_id);

      db.prepare(`
        INSERT INTO operations (operation_id, shop_id, actor_role, actor_id, kind, target_id, submitted_at, result, receipt)
        VALUES (?, ?, 'worker', ?, 'accept_offer', ?, ?, 'confirmed', ?)
      `).run(
        input.operationId,
        DEMO_SHOP_ID,
        worker.worker_id,
        offer.offer_id,
        nowIso,
        JSON.stringify(receipt)
      );

      db.exec("COMMIT");
      return {
        ok: true,
        alreadyRecorded: false,
        receipt,
        nextOfferCandidateName: null,
        workerState: getReplacementWorkerState(db, worker.worker_id)!,
      };
    }

    // Decision === "decline"
    const declineUpd = db
      .prepare(`
        UPDATE offers SET state = 'declined', answered_at = ?
        WHERE offer_id = ? AND state = 'pending'
      `)
      .run(nowIso, offer.offer_id);
    if (declineUpd.changes !== 1) {
      throw new Error("Offer state changed concurrently.");
    }

    db.prepare(`
      INSERT INTO operations (operation_id, shop_id, actor_role, actor_id, kind, target_id, submitted_at, result, receipt)
      VALUES (?, ?, 'worker', ?, 'decline_offer', ?, ?, 'confirmed', ?)
    `).run(
      input.operationId,
      DEMO_SHOP_ID,
      worker.worker_id,
      offer.offer_id,
      nowIso,
      JSON.stringify(receipt)
    );

    const nextOffer = dispatchNextOfferForRequestTx(db, request.request_id, nowIso);
    let nextCandidateName: string | null = null;
    if (nextOffer) {
      const nextRow = db
        .prepare("SELECT display_name FROM workers WHERE worker_id = ?")
        .get(nextOffer.candidate_id) as { display_name: string } | undefined;
      nextCandidateName = nextRow?.display_name ?? null;
    }

    db.exec("COMMIT");
    return {
      ok: true,
      alreadyRecorded: false,
      receipt,
      nextOfferCandidateName: nextCandidateName,
      workerState: getReplacementWorkerState(db, worker.worker_id)!,
    };
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore
    }
    throw err;
  }
}

export function getReplacementWorkerState(
  db: DatabaseSync,
  workerIdOrSlug: string
): ReplacementWorkerState | null {
  const workerId = resolveWorkerId(workerIdOrSlug);
  if (!workerId) return null;

  // Ensure any 'searching' request from Chunk 1 has dispatched its first offer
  reconcileOpenFillRequests(db, DEMO_NOW_ISO);

  const worker = db
    .prepare("SELECT * FROM workers WHERE worker_id = ?")
    .get(workerId) as WorkerRow | undefined;
  if (!worker) return null;

  const opSourceRow = db
    .prepare(`
      SELECT o.receipt
      FROM operations o
      WHERE o.kind = 'report_absence' AND o.result = 'confirmed'
      ORDER BY o.submitted_at DESC
      LIMIT 1
    `)
    .get() as { receipt: string } | undefined;

  let latestAbsenceSource: CandidateOfferSummary["source"] = null;
  if (opSourceRow?.receipt) {
    try {
      const parsed = JSON.parse(opSourceRow.receipt) as { source?: CandidateOfferSummary["source"] };
      latestAbsenceSource = parsed.source ?? null;
    } catch {
      latestAbsenceSource = null;
    }
  }

  const mapOfferRow = (row: {
    offer_id: string;
    request_id: string;
    shift_id: string;
    shift_label: string;
    service_date: string;
    starts_at: string;
    ends_at: string;
    absent_worker_name: string;
    candidate_id: string;
    candidate_name: string;
    order_number: number;
    offered_at: string;
    expires_at: string;
    answered_at: string | null;
    state: CandidateOfferSummary["state"];
  }): CandidateOfferSummary => ({
    offerId: row.offer_id,
    requestId: row.request_id,
    shiftId: row.shift_id,
    shiftLabel: row.shift_label,
    shiftLabelTa: row.shift_id === "S01" ? "காலை வெல்டிங் ஷிப்ட்" : row.shift_label,
    serviceDate: row.service_date,
    dateDisplay: "Nov 30, 2026",
    timeRangeLabel: formatShiftTimeRange(row.shift_id, row.starts_at, row.ends_at),
    absentWorkerName: row.absent_worker_name,
    candidateId: row.candidate_id,
    candidateName: row.candidate_name,
    orderNumber: row.order_number,
    offeredAt: row.offered_at,
    expiresAt: row.expires_at,
    answeredAt: row.answered_at,
    state: row.state,
    source: latestAbsenceSource,
  });

  const offerSql = `
    SELECT o.offer_id, o.request_id, fr.shift_id, s.label AS shift_label,
           s.service_date, s.starts_at, s.ends_at,
           aw.display_name AS absent_worker_name,
           o.candidate_id, cw.display_name AS candidate_name,
           o.order_number, o.offered_at, o.expires_at, o.answered_at, o.state
    FROM offers o
    JOIN fill_requests fr ON fr.request_id = o.request_id
    JOIN shifts s ON s.shift_id = fr.shift_id
    JOIN workers aw ON aw.worker_id = fr.absent_worker_id
    JOIN workers cw ON cw.worker_id = o.candidate_id
    WHERE o.candidate_id = ?
  `;

  const pendingRow = db
    .prepare(`${offerSql} AND o.state = 'pending' ORDER BY o.offered_at DESC LIMIT 1`)
    .get(workerId) as Parameters<typeof mapOfferRow>[0] | undefined;

  const latestRow = db
    .prepare(`${offerSql} ORDER BY o.offered_at DESC, o.order_number DESC LIMIT 1`)
    .get(workerId) as Parameters<typeof mapOfferRow>[0] | undefined;

  const coveringRow = db
    .prepare(`
      SELECT s.shift_id, s.label, s.service_date, s.starts_at, s.ends_at, ow.display_name AS original_worker_name
      FROM shifts s
      JOIN workers ow ON ow.worker_id = s.original_worker_id
      WHERE s.assigned_worker_id = ? AND s.original_worker_id != ?
      ORDER BY s.starts_at ASC
      LIMIT 1
    `)
    .get(workerId, workerId) as
    | {
        shift_id: string;
        label: string;
        service_date: string;
        starts_at: string;
        ends_at: string;
        original_worker_name: string;
      }
    | undefined;

  const assignedRows = db
    .prepare(`
      SELECT shift_id, label, service_date, starts_at, ends_at
      FROM shifts
      WHERE assigned_worker_id = ?
      ORDER BY starts_at ASC
    `)
    .all(workerId) as Array<{
    shift_id: string;
    label: string;
    service_date: string;
    starts_at: string;
    ends_at: string;
  }>;

  const opRow = db
    .prepare(`
      SELECT receipt
      FROM operations
      WHERE actor_id = ? AND kind IN ('accept_offer', 'decline_offer') AND result = 'confirmed'
      ORDER BY submitted_at DESC
      LIMIT 1
    `)
    .get(workerId) as { receipt: string } | undefined;

  let receipt: OfferReplyReceipt | null = null;
  if (opRow?.receipt) {
    try {
      receipt = JSON.parse(opRow.receipt) as OfferReplyReceipt;
    } catch {
      receipt = null;
    }
  }

  return {
    demoDate: DEMO_TODAY_DATE,
    demoDateEn: "Mon, Nov 30, 2026",
    demoClockLabel: "Nov 30, 2026 · 06:30 IST (Demo Day)",
    shopId: DEMO_SHOP_ID,
    shopName: DEMO_SHOP_NAME,
    worker: {
      workerId: worker.worker_id,
      displayName: worker.display_name,
      language: worker.language,
      skills: parseSkills(worker.skills),
      priorOtMinutes: worker.prior_ot_minutes,
    },
    pendingOffer: pendingRow ? mapOfferRow(pendingRow) : null,
    latestOffer: latestRow ? mapOfferRow(latestRow) : null,
    coveringShift: coveringRow
      ? {
          shiftId: coveringRow.shift_id,
          label: coveringRow.label,
          labelTa: coveringRow.shift_id === "S01" ? "காலை வெல்டிங் ஷிப்ட்" : coveringRow.label,
          serviceDate: coveringRow.service_date,
          dateDisplay: "Nov 30, 2026",
          timeRangeLabel: formatShiftTimeRange(
            coveringRow.shift_id,
            coveringRow.starts_at,
            coveringRow.ends_at
          ),
          coveringForName: coveringRow.original_worker_name,
        }
      : null,
    assignedShifts: assignedRows.map((s) => ({
      shiftId: s.shift_id,
      label: s.label,
      serviceDate: s.service_date,
      timeRangeLabel: formatShiftTimeRange(s.shift_id, s.starts_at, s.ends_at),
    })),
    receipt,
  };
}

function buildOwnerHeadline(
  shiftLabel: string,
  assignedWorkerName: string | null,
  fillRequest: {
    state: "searching" | "offered" | "filled" | "needs_owner";
    pendingCandidateName: string | null;
    acceptedWorkerName: string | null;
  } | null
): string {
  const lowerLabel = shiftLabel.toLowerCase();
  if (!fillRequest) {
    return assignedWorkerName
      ? `${shiftLabel} assigned to ${assignedWorkerName}.`
      : `${shiftLabel} is unassigned.`;
  }
  if (assignedWorkerName && fillRequest.state === "filled") {
    return `${assignedWorkerName} is covering ${lowerLabel}.`;
  }
  if (fillRequest.state === "offered" && fillRequest.pendingCandidateName) {
    return `${shiftLabel} shift open, waiting for ${fillRequest.pendingCandidateName}.`;
  }
  if (fillRequest.state === "needs_owner") {
    return `${shiftLabel} still needs cover.`;
  }
  return `${shiftLabel} shift open, searching for cover.`;
}

export function getOwnerDashboardState(db: DatabaseSync): OwnerDashboardState {
  // Ensure any open 'searching' request from Chunk 1 automatically dispatches its first offer
  reconcileOpenFillRequests(db, DEMO_NOW_ISO);

  const absenceCountRow = db
    .prepare(`
      SELECT COUNT(*) AS count
      FROM attendance a
      JOIN shifts s ON s.shift_id = a.shift_id
      WHERE s.service_date = ? AND a.status = 'absent'
    `)
    .get(DEMO_TODAY_DATE) as { count: number };

  const coveredCountRow = db
    .prepare(`
      SELECT COUNT(*) AS count
      FROM fill_requests fr
      JOIN shifts s ON s.shift_id = fr.shift_id
      WHERE s.service_date = ? AND fr.state = 'filled'
    `)
    .get(DEMO_TODAY_DATE) as { count: number };

  const openShiftCountRow = db
    .prepare(`
      SELECT COUNT(DISTINCT s.shift_id) AS count
      FROM shifts s
      JOIN attendance a ON a.shift_id = s.shift_id
      WHERE s.service_date = ?
        AND a.status = 'absent'
        AND s.assigned_worker_id IS NULL
    `)
    .get(DEMO_TODAY_DATE) as { count: number };

  const shiftRows = db
    .prepare(`
      SELECT s.*, ow.display_name AS original_worker_name, aw.display_name AS assigned_worker_name
      FROM shifts s
      JOIN workers ow ON ow.worker_id = s.original_worker_id
      LEFT JOIN workers aw ON aw.worker_id = s.assigned_worker_id
      WHERE s.service_date = ?
      ORDER BY s.shift_id ASC
    `)
    .all(DEMO_TODAY_DATE) as unknown as Array<
    ShiftRow & {
      original_worker_name: string;
      assigned_worker_name: string | null;
    }
  >;

  const shifts: OwnerShiftRow[] = shiftRows.map((s) => {
    const fr = db
      .prepare(`
        SELECT fr.*, aw.display_name AS absent_worker_name, acc.display_name AS accepted_worker_name
        FROM fill_requests fr
        JOIN workers aw ON aw.worker_id = fr.absent_worker_id
        LEFT JOIN workers acc ON acc.worker_id = fr.accepted_worker_id
        WHERE fr.shift_id = ?
        ORDER BY fr.opened_at DESC
        LIMIT 1
      `)
      .get(s.shift_id) as
      | (FillRequestRow & {
          absent_worker_name: string;
          accepted_worker_name: string | null;
        })
      | undefined;

    const offers = fr
      ? (db
          .prepare(`
            SELECT o.offer_id, o.candidate_id, w.display_name AS candidate_name,
                   o.order_number, o.state, o.offered_at, o.answered_at
            FROM offers o
            JOIN workers w ON w.worker_id = o.candidate_id
            WHERE o.request_id = ?
            ORDER BY o.order_number ASC
          `)
          .all(fr.request_id) as Array<{
          offer_id: string;
          candidate_id: string;
          candidate_name: string;
          order_number: number;
          state: "pending" | "accepted" | "declined" | "expired" | "invalidated";
          offered_at: string;
          answered_at: string | null;
        }>)
      : [];

    const absOp = fr
      ? (db
          .prepare(`
            SELECT receipt FROM operations
            WHERE actor_id = ? AND target_id = ? AND kind = 'report_absence' AND result = 'confirmed'
            ORDER BY submitted_at DESC
            LIMIT 1
          `)
          .get(fr.absent_worker_id, s.shift_id) as { receipt: string } | undefined)
      : undefined;

    let absSource: "sample" | "sarvam" | "wispr" | "clarified" | null = null;
    if (absOp?.receipt) {
      try {
        absSource = (JSON.parse(absOp.receipt) as { source?: typeof absSource }).source ?? null;
      } catch {
        absSource = null;
      }
    }

    const pendingOffer = offers.find((o) => o.state === "pending") ?? null;
    const fillRequestSummary = fr
      ? {
          requestId: fr.request_id,
          state: fr.state,
          absentWorkerName: fr.absent_worker_name,
          acceptedWorkerName: fr.accepted_worker_name,
          pendingCandidateId: pendingOffer?.candidate_id ?? null,
          pendingCandidateName: pendingOffer?.candidate_name ?? null,
          attemptsCount: offers.length,
          source: absSource,
        }
      : null;

    return {
      shiftId: s.shift_id,
      label: s.label,
      serviceDate: s.service_date,
      dateDisplay: "Nov 30, 2026",
      timeRangeLabel: formatShiftTimeRange(s.shift_id, s.starts_at, s.ends_at),
      requiredSkill: s.required_skill,
      originalWorkerId: s.original_worker_id,
      originalWorkerName: s.original_worker_name,
      assignedWorkerId: s.assigned_worker_id,
      assignedWorkerName: s.assigned_worker_name,
      statusHeadline: buildOwnerHeadline(s.label, s.assigned_worker_name, fillRequestSummary),
      fillRequest: fillRequestSummary,
      offers: offers.map((o) => ({
        offerId: o.offer_id,
        candidateId: o.candidate_id,
        candidateName: o.candidate_name,
        orderNumber: o.order_number,
        state: o.state,
        offeredAt: o.offered_at,
        answeredAt: o.answered_at,
      })),
    };
  });

  const rosterRows = db
    .prepare(`
      SELECT w.worker_id, w.display_name, w.language, w.skills, w.prior_ot_minutes,
             a.available_from, a.available_until
      FROM workers w
      LEFT JOIN availability a ON a.worker_id = w.worker_id
      WHERE w.shop_id = ?
      ORDER BY w.worker_id ASC
    `)
    .all(DEMO_SHOP_ID) as Array<{
    worker_id: string;
    display_name: string;
    language: string;
    skills: string;
    prior_ot_minutes: number;
    available_from: string | null;
    available_until: string | null;
  }>;

  const roster: OwnerRosterWorker[] = rosterRows.map((w) => {
    const assigned = shiftRows.find((s) => s.assigned_worker_id === w.worker_id);
    return {
      workerId: w.worker_id,
      displayName: w.display_name,
      language: w.language,
      skills: parseSkills(w.skills),
      priorOtMinutes: w.prior_ot_minutes,
      availabilityLabel:
        w.available_from && w.available_until ? "8:00 AM – 12:00 PM" : "Unavailable",
      assignedShiftLabel: assigned
        ? `${assigned.label} (${formatShiftTimeRange(assigned.shift_id, assigned.starts_at, assigned.ends_at)})`
        : null,
    };
  });

  return {
    demoDate: DEMO_TODAY_DATE,
    demoDateEn: "Mon, Nov 30, 2026",
    demoClockLabel: "Nov 30, 2026 · 06:30 IST (Demo Day)",
    shopId: DEMO_SHOP_ID,
    shopName: DEMO_SHOP_NAME,
    counts: {
      absences: absenceCountRow.count,
      covered: coveredCountRow.count,
      openShifts: openShiftCountRow.count,
    },
    shifts,
    roster,
  };
}
