import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DEMO_NOW_ISO, DEMO_SHOP_ID, DEMO_SHOP_NAME, DEMO_TODAY_DATE } from "./clock";
import { dispatchNextOfferForRequestTx } from "./coverage";
import type { AbsenceReceipt, RaviWorkerState, SmokeTrialRecord } from "./types";

export type { AbsenceReceipt, RaviWorkerState, SmokeTrialRecord } from "./types";

const globalForDb = globalThis as unknown as {
  __vidiDb?: DatabaseSync;
  __vidiDbPath?: string;
};

export function resolveDbPath(): string {
  return process.env.DATABASE_PATH || path.join(process.cwd(), "data", "vidi.db");
}

export function openDatabase(dbPath: string): DatabaseSync {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);
  initSchema(db);
  ensureSeeded(db);
  return db;
}

export function getDb(): DatabaseSync {
  const dbPath = resolveDbPath();
  if (!globalForDb.__vidiDb || globalForDb.__vidiDbPath !== dbPath) {
    globalForDb.__vidiDb = openDatabase(dbPath);
    globalForDb.__vidiDbPath = dbPath;
  }
  return globalForDb.__vidiDb;
}

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS workers (
      worker_id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL,
      display_name TEXT NOT NULL,
      language TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      skills TEXT NOT NULL,
      prior_ot_minutes INTEGER NOT NULL DEFAULT 0,
      balance_week_start TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS availability (
      worker_id TEXT NOT NULL REFERENCES workers(worker_id),
      available_from TEXT NOT NULL,
      available_until TEXT NOT NULL,
      PRIMARY KEY (worker_id, available_from, available_until)
    );

    CREATE TABLE IF NOT EXISTS shifts (
      shift_id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL,
      label TEXT NOT NULL,
      service_date TEXT NOT NULL,
      starts_at TEXT NOT NULL,
      ends_at TEXT NOT NULL,
      required_skill TEXT NOT NULL,
      original_worker_id TEXT NOT NULL REFERENCES workers(worker_id),
      assigned_worker_id TEXT REFERENCES workers(worker_id),
      revision INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS attendance (
      worker_id TEXT NOT NULL REFERENCES workers(worker_id),
      shift_id TEXT NOT NULL REFERENCES shifts(shift_id),
      status TEXT NOT NULL CHECK (status IN ('present', 'absent')),
      recorded_at TEXT NOT NULL,
      operation_id TEXT NOT NULL,
      PRIMARY KEY (worker_id, shift_id)
    );

    CREATE TABLE IF NOT EXISTS fill_requests (
      request_id TEXT PRIMARY KEY,
      shift_id TEXT NOT NULL REFERENCES shifts(shift_id),
      absent_worker_id TEXT NOT NULL REFERENCES workers(worker_id),
      state TEXT NOT NULL CHECK (state IN ('searching', 'offered', 'filled', 'needs_owner')),
      opened_at TEXT NOT NULL,
      accepted_worker_id TEXT REFERENCES workers(worker_id),
      closed_at TEXT
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_fill_requests_open_shift
      ON fill_requests (shift_id)
      WHERE state IN ('searching', 'offered');

    CREATE TABLE IF NOT EXISTS offers (
      offer_id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES fill_requests(request_id),
      candidate_id TEXT NOT NULL REFERENCES workers(worker_id),
      order_number INTEGER NOT NULL,
      offered_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      answered_at TEXT,
      state TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'declined', 'expired', 'invalidated')),
      UNIQUE (request_id, candidate_id)
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_offers_one_pending_per_request
      ON offers (request_id)
      WHERE state = 'pending';

    CREATE TABLE IF NOT EXISTS operations (
      operation_id TEXT PRIMARY KEY,
      shop_id TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      kind TEXT NOT NULL,
      target_id TEXT NOT NULL,
      submitted_at TEXT NOT NULL,
      result TEXT NOT NULL,
      receipt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS smoke_trials (
      trial_id TEXT PRIMARY KEY,
      speaker_label TEXT NOT NULL,
      setting TEXT NOT NULL CHECK (setting IN ('quiet', 'noisy')),
      intended TEXT NOT NULL CHECK (intended IN ('cannot_come', 'can_come')),
      transcript TEXT,
      detected_polarity TEXT NOT NULL CHECK (detected_polarity IN ('cannot_come', 'can_come', 'unclear', 'failed')),
      outcome TEXT NOT NULL CHECK (outcome IN ('correct', 'reversed', 'unclear', 'failed')),
      switched_to_sample INTEGER NOT NULL DEFAULT 0,
      provider TEXT NOT NULL,
      model TEXT,
      elapsed_ms INTEGER,
      error_message TEXT,
      created_at TEXT NOT NULL
    );
  `);
}

function seedRows(db: DatabaseSync): void {
  const insertWorker = db.prepare(`
    INSERT INTO workers (worker_id, shop_id, display_name, language, active, skills, prior_ot_minutes, balance_week_start)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?)
  `);
  const insertAvailability = db.prepare(`
    INSERT INTO availability (worker_id, available_from, available_until)
    VALUES (?, ?, ?)
  `);
  const insertShift = db.prepare(`
    INSERT INTO shifts (shift_id, shop_id, label, service_date, starts_at, ends_at, required_skill, original_worker_id, assigned_worker_id, revision)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  const workers: Array<[string, string, string, string[], number]> = [
    ["W01", "Ravi", "Tamil", ["weld"], 0],
    ["W02", "Meena", "Tamil", ["weld"], 0],
    ["W03", "Arjun", "Hindi", ["weld"], 60],
    ["W04", "Selvi", "Tamil", ["pack"], 0],
    ["W05", "Raju", "Hindi", ["weld", "pack"], 0],
  ];

  for (const [id, name, lang, skills, ot] of workers) {
    insertWorker.run(id, DEMO_SHOP_ID, name, lang, JSON.stringify(skills), ot, DEMO_TODAY_DATE);
    insertAvailability.run(id, `${DEMO_TODAY_DATE}T08:00:00+05:30`, `${DEMO_TODAY_DATE}T12:00:00+05:30`);
  }

  insertShift.run(
    "S01",
    DEMO_SHOP_ID,
    "Morning welding",
    DEMO_TODAY_DATE,
    `${DEMO_TODAY_DATE}T08:00:00+05:30`,
    `${DEMO_TODAY_DATE}T12:00:00+05:30`,
    "weld",
    "W01",
    "W01"
  );

  insertShift.run(
    "S02",
    DEMO_SHOP_ID,
    "Morning packing",
    DEMO_TODAY_DATE,
    `${DEMO_TODAY_DATE}T09:00:00+05:30`,
    `${DEMO_TODAY_DATE}T11:00:00+05:30`,
    "pack",
    "W05",
    "W05"
  );
}

export function ensureSeeded(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) AS count FROM workers").get() as { count: number };
  if (row.count > 0) {
    return;
  }
  db.exec("BEGIN IMMEDIATE");
  try {
    const check = db.prepare("SELECT COUNT(*) AS count FROM workers").get() as { count: number };
    if (check.count === 0) {
      seedRows(db);
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function resetDemoDatabase(db: DatabaseSync): RaviWorkerState {
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(`
      DELETE FROM operations;
      DELETE FROM offers;
      DELETE FROM fill_requests;
      DELETE FROM attendance;
      DELETE FROM shifts;
      DELETE FROM availability;
      DELETE FROM workers;
    `);
    seedRows(db);
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  return getRaviWorkerState(db);
}

export function getRaviWorkerState(db: DatabaseSync): RaviWorkerState {
  const worker = db
    .prepare("SELECT worker_id, shop_id, display_name, language FROM workers WHERE worker_id = 'W01'")
    .get() as { worker_id: string; shop_id: string; display_name: string; language: string };

  const shift = db
    .prepare(`
      SELECT s.shift_id, s.shop_id, s.label, s.service_date, s.starts_at, s.ends_at, s.required_skill,
             s.original_worker_id, s.assigned_worker_id, s.revision,
             aw.display_name AS assigned_worker_name
      FROM shifts s
      LEFT JOIN workers aw ON aw.worker_id = s.assigned_worker_id
      WHERE s.shift_id = 'S01'
    `)
    .get() as {
    shift_id: string;
    shop_id: string;
    label: string;
    service_date: string;
    starts_at: string;
    ends_at: string;
    required_skill: string;
    original_worker_id: string;
    assigned_worker_id: string | null;
    assigned_worker_name: string | null;
    revision: number;
  };

  const attendance = db
    .prepare(`
      SELECT status, recorded_at, operation_id
      FROM attendance
      WHERE worker_id = 'W01' AND shift_id = 'S01'
    `)
    .get() as { status: "present" | "absent"; recorded_at: string; operation_id: string } | undefined;

  const fillRequest = db
    .prepare(`
      SELECT request_id, state, opened_at
      FROM fill_requests
      WHERE shift_id = 'S01' AND state IN ('searching', 'offered', 'needs_owner', 'filled')
      ORDER BY opened_at DESC
      LIMIT 1
    `)
    .get() as {
    request_id: string;
    state: "searching" | "offered" | "filled" | "needs_owner";
    opened_at: string;
  } | undefined;

  const opRow = db
    .prepare(`
      SELECT receipt
      FROM operations
      WHERE actor_id = 'W01' AND target_id = 'S01' AND kind = 'report_absence' AND result = 'confirmed'
      ORDER BY submitted_at DESC
      LIMIT 1
    `)
    .get() as { receipt: string } | undefined;

  const absenceCountRow = db
    .prepare(`
      SELECT COUNT(*) AS count
      FROM attendance a
      JOIN shifts s ON s.shift_id = a.shift_id
      WHERE s.service_date = ? AND a.status = 'absent'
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

  let parsedReceipt: AbsenceReceipt | null = null;
  if (opRow?.receipt) {
    try {
      parsedReceipt = JSON.parse(opRow.receipt) as AbsenceReceipt;
    } catch {
      parsedReceipt = null;
    }
  }

  const sttProvider = (process.env.STT_PROVIDER || "sarvam").trim().toLowerCase();
  const sttKeyConfigured =
    sttProvider === "wispr"
      ? Boolean(process.env.WISPR_API_KEY?.trim())
      : Boolean(process.env.SARVAM_API_KEY?.trim());

  return {
    demoDate: DEMO_TODAY_DATE,
    demoDateEn: "Mon, Nov 30, 2026",
    demoDateTa: "நவம்பர் 30, 2026 (திங்கள்)",
    demoClockLabel: "Nov 30, 2026 · 06:30 IST (Demo Day)",
    sttKeyConfigured,
    sttProvider,
    shopId: DEMO_SHOP_ID,
    shopName: DEMO_SHOP_NAME,
    worker: {
      workerId: worker.worker_id,
      displayName: worker.display_name,
      language: worker.language,
    },
    shift: {
      shiftId: shift.shift_id,
      label: shift.label,
      labelTa: "காலை வெல்டிங் ஷிப்ட்",
      serviceDate: shift.service_date,
      startsAt: shift.starts_at,
      endsAt: shift.ends_at,
      timeRangeLabel: "8:00 AM – 12:00 PM",
      requiredSkill: shift.required_skill,
      originalWorkerId: shift.original_worker_id,
      assignedWorkerId: shift.assigned_worker_id,
      assignedWorkerName: shift.assigned_worker_name,
      isAssignedToRavi: shift.assigned_worker_id === "W01",
      isOpenForCover: shift.assigned_worker_id === null,
      revision: shift.revision,
    },
    attendance: attendance
      ? {
          status: attendance.status,
          recordedAt: attendance.recorded_at,
          operationId: attendance.operation_id,
        }
      : null,
    fillRequest: fillRequest
      ? {
          requestId: fillRequest.request_id,
          state: fillRequest.state,
          openedAt: fillRequest.opened_at,
        }
      : null,
    receipt: parsedReceipt,
    counts: {
      absences: absenceCountRow.count,
      openShifts: openShiftCountRow.count,
    },
  };
}

export interface ConfirmAbsenceInput {
  operationId: string;
  transcript: string;
  source: "sample" | "sarvam" | "wispr" | "clarified";
  expectedRevision?: number;
}

export type ConfirmAbsenceResult =
  | {
      ok: true;
      alreadyRecorded: boolean;
      receipt: AbsenceReceipt;
      state: RaviWorkerState;
    }
  | {
      ok: false;
      code: "REVISION_CONFLICT" | "CONFLICTING_ATTENDANCE" | "NOT_ASSIGNED" | "DUPLICATE_OPERATION_MISMATCH";
      message: string;
      state: RaviWorkerState;
    };

export function confirmRaviAbsence(db: DatabaseSync, input: ConfirmAbsenceInput): ConfirmAbsenceResult {
  const nowIso = DEMO_NOW_ISO;
  db.exec("BEGIN IMMEDIATE");
  try {
    // 1. Idempotent lookup by operationId
    const existingOp = db
      .prepare(`
        SELECT kind, target_id, actor_id, receipt
        FROM operations
        WHERE operation_id = ?
      `)
      .get(input.operationId) as
      | { kind: string; target_id: string; actor_id: string; receipt: string }
      | undefined;

    if (existingOp) {
      if (existingOp.kind !== "report_absence" || existingOp.target_id !== "S01" || existingOp.actor_id !== "W01") {
        db.exec("ROLLBACK");
        return {
          ok: false,
          code: "DUPLICATE_OPERATION_MISMATCH",
          message: "Operation ID already used for a different action.",
          state: getRaviWorkerState(db),
        };
      }
      db.exec("COMMIT");
      return {
        ok: true,
        alreadyRecorded: true,
        receipt: JSON.parse(existingOp.receipt) as AbsenceReceipt,
        state: getRaviWorkerState(db),
      };
    }

    // 2. Check existing attendance for Ravi + S01
    const existingAttendance = db
      .prepare(`
        SELECT status, operation_id
        FROM attendance
        WHERE worker_id = 'W01' AND shift_id = 'S01'
      `)
      .get() as { status: "present" | "absent"; operation_id: string } | undefined;

    if (existingAttendance) {
      if (existingAttendance.status === "absent") {
        const priorOp = db
          .prepare("SELECT receipt FROM operations WHERE operation_id = ?")
          .get(existingAttendance.operation_id) as { receipt: string } | undefined;
        if (priorOp) {
          db.exec("COMMIT");
          return {
            ok: true,
            alreadyRecorded: true,
            receipt: JSON.parse(priorOp.receipt) as AbsenceReceipt,
            state: getRaviWorkerState(db),
          };
        }
      }
      db.exec("ROLLBACK");
      return {
        ok: false,
        code: "CONFLICTING_ATTENDANCE",
        message: "Attendance is already recorded for this shift.",
        state: getRaviWorkerState(db),
      };
    }

    // 3. Check shift assignment & revision
    const shift = db
      .prepare(`
        SELECT shift_id, label, service_date, assigned_worker_id, revision
        FROM shifts
        WHERE shift_id = 'S01'
      `)
      .get() as {
      shift_id: string;
      label: string;
      service_date: string;
      assigned_worker_id: string | null;
      revision: number;
    };

    if (input.expectedRevision !== undefined && shift.revision !== input.expectedRevision) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        code: "REVISION_CONFLICT",
        message: "Shift assignment changed before confirmation. Please review the latest shift status.",
        state: getRaviWorkerState(db),
      };
    }

    if (shift.assigned_worker_id !== "W01") {
      db.exec("ROLLBACK");
      return {
        ok: false,
        code: "NOT_ASSIGNED",
        message: "Ravi is not currently assigned to this shift.",
        state: getRaviWorkerState(db),
      };
    }

    // 4. Write absence, open shift for cover, create fill request, and save receipt in one transaction
    db.prepare(`
      INSERT INTO attendance (worker_id, shift_id, status, recorded_at, operation_id)
      VALUES ('W01', 'S01', 'absent', ?, ?)
    `).run(nowIso, input.operationId);

    const updateResult = db
      .prepare(`
        UPDATE shifts
        SET assigned_worker_id = NULL, revision = revision + 1
        WHERE shift_id = 'S01' AND assigned_worker_id = 'W01' AND revision = ?
      `)
      .run(shift.revision);

    if (updateResult.changes !== 1) {
      throw new Error("Failed to mark shift open for cover atomically.");
    }

    const requestId = `REQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    db.prepare(`
      INSERT INTO fill_requests (request_id, shift_id, absent_worker_id, state, opened_at)
      VALUES (?, 'S01', 'W01', 'searching', ?)
    `).run(requestId, nowIso);

    const receipt: AbsenceReceipt = {
      operationId: input.operationId,
      requestId,
      workerId: "W01",
      workerName: "Ravi",
      shopId: DEMO_SHOP_ID,
      shopName: DEMO_SHOP_NAME,
      shiftId: "S01",
      shiftLabel: shift.label,
      serviceDate: shift.service_date,
      dateDisplay: "Nov 30, 2026",
      timeRange: "8:00 AM – 12:00 PM",
      attendanceStatus: "absent",
      shiftStatus: "open_for_cover",
      source: input.source,
      transcript: input.transcript,
      confirmedAt: nowIso,
    };

    db.prepare(`
      INSERT INTO operations (operation_id, shop_id, actor_role, actor_id, kind, target_id, submitted_at, result, receipt)
      VALUES (?, ?, 'worker', 'W01', 'report_absence', 'S01', ?, 'confirmed', ?)
    `).run(input.operationId, DEMO_SHOP_ID, nowIso, JSON.stringify(receipt));

    // Automatically offer the open shift to the top-ranked eligible replacement (e.g., Meena)
    dispatchNextOfferForRequestTx(db, requestId, nowIso);

    db.exec("COMMIT");

    return {
      ok: true,
      alreadyRecorded: false,
      receipt,
      state: getRaviWorkerState(db),
    };
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // ignore if already rolled back
    }
    throw err;
  }
}

export function classifySmokeTrial(
  intended: "cannot_come" | "can_come",
  detected: "cannot_come" | "can_come" | "unclear" | "failed"
): "correct" | "reversed" | "unclear" | "failed" {
  if (detected === "failed") return "failed";
  if (detected === "unclear") return "unclear";
  return detected === intended ? "correct" : "reversed";
}

function mapSmokeRow(row: {
  trial_id: string;
  speaker_label: string;
  setting: "quiet" | "noisy";
  intended: "cannot_come" | "can_come";
  transcript: string | null;
  detected_polarity: "cannot_come" | "can_come" | "unclear" | "failed";
  outcome: "correct" | "reversed" | "unclear" | "failed";
  switched_to_sample: number;
  provider: string;
  model: string | null;
  elapsed_ms: number | null;
  error_message: string | null;
  created_at: string;
}): SmokeTrialRecord {
  return {
    trialId: row.trial_id,
    speakerLabel: row.speaker_label,
    setting: row.setting,
    intended: row.intended,
    transcript: row.transcript,
    detectedPolarity: row.detected_polarity,
    outcome: row.outcome,
    switchedToSample: row.switched_to_sample === 1,
    provider: row.provider,
    model: row.model,
    elapsedMs: row.elapsed_ms,
    errorMessage: row.error_message,
    createdAt: row.created_at,
  };
}

export function listSmokeTrials(db: DatabaseSync): SmokeTrialRecord[] {
  const rows = db
    .prepare("SELECT * FROM smoke_trials ORDER BY created_at ASC")
    .all() as unknown as Array<Parameters<typeof mapSmokeRow>[0]>;
  return rows.map(mapSmokeRow);
}

export function recordSmokeTrial(
  db: DatabaseSync,
  input: {
    speakerLabel: string;
    setting: "quiet" | "noisy";
    intended: "cannot_come" | "can_come";
    transcript: string | null;
    detectedPolarity: "cannot_come" | "can_come" | "unclear" | "failed";
    provider: string;
    model?: string | null;
    elapsedMs?: number | null;
    errorMessage?: string | null;
    switchedToSample?: boolean;
  }
): SmokeTrialRecord {
  const trialId = `TRIAL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const outcome = classifySmokeTrial(input.intended, input.detectedPolarity);
  const createdAt = new Date().toISOString();
  db.prepare(`
    INSERT INTO smoke_trials (
      trial_id, speaker_label, setting, intended, transcript,
      detected_polarity, outcome, switched_to_sample, provider, model, elapsed_ms, error_message, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    trialId,
    input.speakerLabel,
    input.setting,
    input.intended,
    input.transcript,
    input.detectedPolarity,
    outcome,
    input.switchedToSample ? 1 : 0,
    input.provider,
    input.model ?? null,
    input.elapsedMs ?? null,
    input.errorMessage ?? null,
    createdAt
  );
  const row = db
    .prepare("SELECT * FROM smoke_trials WHERE trial_id = ?")
    .get(trialId) as unknown as Parameters<typeof mapSmokeRow>[0];
  return mapSmokeRow(row);
}

export function markSmokeTrialSwitchedToSample(
  db: DatabaseSync,
  trialId: string
): void {
  db.prepare("UPDATE smoke_trials SET switched_to_sample = 1 WHERE trial_id = ?").run(trialId);
}

export function deleteSmokeTrial(db: DatabaseSync, trialId: string): void {
  db.prepare("DELETE FROM smoke_trials WHERE trial_id = ?").run(trialId);
}

export function clearSmokeTrials(db: DatabaseSync): void {
  db.prepare("DELETE FROM smoke_trials").run();
}

