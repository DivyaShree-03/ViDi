export interface AbsenceReceipt {
  operationId: string;
  requestId: string;
  workerId: string;
  workerName: string;
  shopId: string;
  shopName: string;
  shiftId: string;
  shiftLabel: string;
  serviceDate: string;
  dateDisplay: string;
  timeRange: string;
  attendanceStatus: "absent";
  shiftStatus: "open_for_cover";
  source: "sample" | "sarvam" | "wispr" | "clarified";
  transcript: string;
  confirmedAt: string;
}

export interface OfferReplyReceipt {
  operationId: string;
  offerId: string;
  requestId: string;
  workerId: string;
  workerName: string;
  shiftId: string;
  shiftLabel: string;
  serviceDate: string;
  dateDisplay: string;
  timeRange: string;
  decision: "accepted" | "declined";
  answeredAt: string;
}

export interface RaviWorkerState {
  demoDate: string;
  demoDateEn: string;
  demoDateTa: string;
  demoClockLabel: string;
  sttKeyConfigured: boolean;
  sttProvider: string;
  shopId: string;
  shopName: string;
  worker: {
    workerId: string;
    displayName: string;
    language: string;
  };
  shift: {
    shiftId: string;
    label: string;
    labelTa: string;
    serviceDate: string;
    startsAt: string;
    endsAt: string;
    timeRangeLabel: string;
    requiredSkill: string;
    originalWorkerId: string;
    assignedWorkerId: string | null;
    assignedWorkerName: string | null;
    isAssignedToRavi: boolean;
    isOpenForCover: boolean;
    revision: number;
  };
  attendance: {
    status: "present" | "absent";
    recordedAt: string;
    operationId: string;
  } | null;
  fillRequest: {
    requestId: string;
    state: "searching" | "offered" | "filled" | "needs_owner";
    openedAt: string;
  } | null;
  receipt: AbsenceReceipt | null;
  counts: {
    absences: number;
    openShifts: number;
  };
}

export interface CandidateOfferSummary {
  offerId: string;
  requestId: string;
  shiftId: string;
  shiftLabel: string;
  shiftLabelTa: string;
  serviceDate: string;
  dateDisplay: string;
  timeRangeLabel: string;
  absentWorkerName: string;
  candidateId: string;
  candidateName: string;
  orderNumber: number;
  offeredAt: string;
  expiresAt: string;
  answeredAt: string | null;
  state: "pending" | "accepted" | "declined" | "expired" | "invalidated";
  source?: "sample" | "sarvam" | "wispr" | "clarified" | null;
}

export interface ReplacementWorkerState {
  demoDate: string;
  demoDateEn: string;
  demoClockLabel: string;
  shopId: string;
  shopName: string;
  worker: {
    workerId: string;
    displayName: string;
    language: string;
    skills: string[];
    priorOtMinutes: number;
  };
  pendingOffer: CandidateOfferSummary | null;
  latestOffer: CandidateOfferSummary | null;
  coveringShift: {
    shiftId: string;
    label: string;
    labelTa: string;
    serviceDate: string;
    dateDisplay: string;
    timeRangeLabel: string;
    coveringForName: string;
  } | null;
  assignedShifts: Array<{
    shiftId: string;
    label: string;
    serviceDate: string;
    timeRangeLabel: string;
  }>;
  receipt: OfferReplyReceipt | null;
}

export interface OwnerShiftRow {
  shiftId: string;
  label: string;
  serviceDate: string;
  dateDisplay: string;
  timeRangeLabel: string;
  requiredSkill: string;
  originalWorkerId: string;
  originalWorkerName: string;
  assignedWorkerId: string | null;
  assignedWorkerName: string | null;
  statusHeadline: string;
  fillRequest: {
    requestId: string;
    state: "searching" | "offered" | "filled" | "needs_owner";
    absentWorkerName: string;
    acceptedWorkerName: string | null;
    pendingCandidateId: string | null;
    pendingCandidateName: string | null;
    attemptsCount: number;
    source?: "sample" | "sarvam" | "wispr" | "clarified" | null;
  } | null;
  offers: Array<{
    offerId: string;
    candidateId: string;
    candidateName: string;
    orderNumber: number;
    state: "pending" | "accepted" | "declined" | "expired" | "invalidated";
    offeredAt: string;
    answeredAt: string | null;
  }>;
}

export interface SmokeTrialRecord {
  trialId: string;
  speakerLabel: string;
  setting: "quiet" | "noisy";
  intended: "cannot_come" | "can_come";
  transcript: string | null;
  detectedPolarity: "cannot_come" | "can_come" | "unclear" | "failed";
  outcome: "correct" | "reversed" | "unclear" | "failed";
  switchedToSample: boolean;
  provider: string;
  model: string | null;
  elapsedMs: number | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface OwnerRosterWorker {
  workerId: string;
  displayName: string;
  language: string;
  skills: string[];
  priorOtMinutes: number;
  availabilityLabel: string;
  assignedShiftLabel: string | null;
}

export interface OwnerDashboardState {
  demoDate: string;
  demoDateEn: string;
  demoClockLabel: string;
  shopId: string;
  shopName: string;
  counts: {
    absences: number;
    covered: number;
    openShifts: number;
  };
  shifts: OwnerShiftRow[];
  roster: OwnerRosterWorker[];
}
