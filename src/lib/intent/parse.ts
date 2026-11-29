export type AttendancePolarity = "cannot_come" | "can_come" | "unclear";

export interface InterpretedUtterance {
  polarity: AttendancePolarity;
  action: "report_absence" | "availability_only" | "clarify";
  serviceDate: string;
  shiftId: string;
  tamilPrompt: string;
  englishPrompt: string;
  reason: string;
}

const CANNOT_COME_PATTERNS: RegExp[] = [
  // Tamil script negative / absence phrases
  /வர\s*முடியாது/,
  /வர\s*முடியாத/,
  /வர\s*முடியல/,
  /வர\s*முடியவில்லை/,
  /வர\s*இயலாது/,
  /வர\s*மாட்டேன்/,
  /வர\s*மாட்டோம்/,
  /வரல(?:\s|$|[.,!?])/,
  /வரவில்லை/,
  /முடியாது/,
  /முடியல/,
  /முடியவில்லை/,
  /லீவு/,
  /லீவ்/,
  /விடுப்பு/,
  /ஆப்சென்ட்/,
  /இல்ல(?:ை)?\s*வரல/,

  // Tanglish / Romanized Tamil negative phrases (including the sample transcript)
  /\bvara\s*mudiya?a?d?t?h?u\b/i,
  /\bvaramudiya?a?d?t?h?u\b/i,
  /\bvara\s*mudiyala\b/i,
  /\bvaramudiyala\b/i,
  /\bvara\s*maaten\b/i,
  /\bvaramaaten\b/i,
  /\bvarala\b/i,
  /\bvaravillai\b/i,
  /\bmudiyaathu\b/i,
  /\bmudiyathu\b/i,
  /\bmudiyaadhu\b/i,
  /\bmudiyadhu\b/i,
  /\bmudiyala\b/i,

  // English phrases (e.g., if code-mixed)
  /\bcan\s*not\s+come\b/i,
  /\bcannot\s+come\b/i,
  /\bcan'?t\s+come\b/i,
  /\bunable\s+to\s+come\b/i,
  /\bwon'?t\s+(?:be\s+able\s+to\s+)?come\b/i,
  /\bnot\s+coming\b/i,
  /\babsent\b/i,
  /\btake\s+leave\b/i,
  /\bon\s+leave\b/i,
];

const CAN_COME_PATTERNS: RegExp[] = [
  // Tamil script positive / can come phrases
  /வர\s*முடியும்/,
  /வரமுடியும்/,
  /வருவேன்/,
  /வர்றேன்/,
  /வரேன்/,
  /வருகிறேன்/,
  /வந்துடுவேன்/,
  /வந்துவிடுவேன்/,
  /வரலாம்/,
  /(?:^|\s)முடியும்(?:\s|$|[.,!?])/,
  /கண்டிப்பா\s*வர/,

  // Tanglish / Romanized Tamil positive phrases
  /\bvara\s*mudiyum\b/i,
  /\bvaramudiyum\b/i,
  /\bvaruven\b/i,
  /\bvarren\b/i,
  /\bvaren\b/i,
  /\bvarugiren\b/i,
  /\bvandhuduven\b/i,
  /\bvaralaam\b/i,
  /\bvarlam\b/i,
  /\bmudiyum\b/i,

  // English positive phrases
  /\bcan\s+come\b/i,
  /\bi\s+will\s+come\b/i,
  /\bi'?ll\s+come\b/i,
  /\bwill\s+attend\b/i,
  /\bable\s+to\s+come\b/i,
];

const UNCERTAIN_OVERRIDE_PATTERNS: RegExp[] = [
  /முடியுமா/,
  /வரலாமா/,
  /தெரியல/,
  /தெரியாது/,
  /பார்க்கலாம்/,
  /சொல்ல\s*முடியல/,
  /\bmudiyuma\b/i,
  /\btheriyala\b/i,
  /\bnot\s+sure\b/i,
  /\bmaybe\b/i,
];

export const SAMPLE_TRANSCRIPT = "iniki kalai shiftuk varamudiyaathu";

export function interpretRaviTranscript(transcript: string): InterpretedUtterance {
  const normalized = transcript.trim();

  if (!normalized) {
    return {
      polarity: "unclear",
      action: "clarify",
      serviceDate: "2026-11-30",
      shiftId: "S01",
      tamilPrompt: "நவம்பர் 30 காலை வெல்டிங் ஷிப்டுக்கு வர முடியுமா, முடியாதா?",
      englishPrompt: "Could you clarify whether you can or cannot come for the Morning Welding shift on Nov 30, 2026?",
      reason: "Transcript was empty.",
    };
  }

  const hasCannot = CANNOT_COME_PATTERNS.some((re) => re.test(normalized));
  const hasCan = CAN_COME_PATTERNS.some((re) => re.test(normalized));
  const hasUncertainCue = UNCERTAIN_OVERRIDE_PATTERNS.some((re) => re.test(normalized));

  // Conflicting polarity or explicit uncertainty -> ask Ravi which he meant
  if ((hasCannot && hasCan) || (hasUncertainCue && !(hasCannot && !hasCan)) || (!hasCannot && !hasCan)) {
    return {
      polarity: "unclear",
      action: "clarify",
      serviceDate: "2026-11-30",
      shiftId: "S01",
      tamilPrompt: "நவம்பர் 30 காலை வெல்டிங் ஷிப்டுக்கு வர முடியுமா, முடியாதா?",
      englishPrompt:
        "It isn't clear whether you can or can't come for Morning Welding on Nov 30, 2026. Which did you mean?",
      reason:
        hasCannot && hasCan
          ? "Both positive and negative cues were detected."
          : "Attendance polarity (can come vs cannot come) was unclear.",
    };
  }

  if (hasCannot) {
    return {
      polarity: "cannot_come",
      action: "report_absence",
      serviceDate: "2026-11-30",
      shiftId: "S01",
      tamilPrompt:
        "நவம்பர் 30, 2026 காலை வெல்டிங் ஷிப்டுக்கு (8:00 AM – 12:00 PM) வர முடியாதுன்னு பதிவு செய்யலாமா?",
      englishPrompt:
        "Do you want to report that you can't come for the Morning Welding shift on November 30, 2026 (8:00 AM – 12:00 PM)?",
      reason: "Detected negative attendance intent (cannot come).",
    };
  }

  // Positive statement of availability: never creates an absence or checks in
  return {
    polarity: "can_come",
    action: "availability_only",
    serviceDate: "2026-11-30",
    shiftId: "S01",
    tamilPrompt:
      "நவம்பர் 30, 2026 காலை வெல்டிங் ஷிப்டுக்கு (8:00 AM – 12:00 PM) வர முடியும்னு சொன்னீங்க. நீங்க இந்த ஷிப்டில் தொடர்கிறீர்கள் — விடுப்பு எதுவும் பதிவு செய்யப்படவில்லை.",
    englishPrompt:
      "You said you can come for Morning Welding on November 30, 2026 (8:00 AM – 12:00 PM). No absence was recorded and you remain assigned.",
    reason: "Detected positive attendance intent (can come).",
  };
}
