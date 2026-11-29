export const DEMO_TODAY_DATE = "2026-11-30";
export const DEMO_NOW_ISO = "2026-11-30T06:30:00+05:30";
export const DEMO_TIMEZONE = "Asia/Kolkata";
export const DEMO_SHOP_ID = "F01";
export const DEMO_SHOP_NAME = "Demo shop";

export function getDemoTodayDate(): string {
  return DEMO_TODAY_DATE;
}

export function getDemoNowIso(): string {
  return DEMO_NOW_ISO;
}

export function formatDemoDateDisplay(): {
  en: string;
  ta: string;
  shortEn: string;
} {
  return {
    en: "Monday, November 30, 2026",
    shortEn: "Nov 30, 2026",
    ta: "நவம்பர் 30, 2026 (திங்கள்)",
  };
}
