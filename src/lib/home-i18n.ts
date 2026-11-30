export type HomeLocale = "en" | "ta" | "hi";

export interface HomeStepCard {
  key: "speak" | "confirm" | "covered";
  title: string;
  body: string;
}

export interface HomeRoleButton {
  key: "ravi" | "meena" | "arjun" | "owner";
  href: string;
  label: string;
  role: string;
}

export interface HomeCopy {
  langName: string;
  htmlLang: string;
  pageTitle: string;
  splashAriaLabel: string;
  splashLine: string;
  skipLabel: string;
  languageLabel: string;
  headline: string;
  lead: string;
  startDemo: string;
  tryDuration: string;
  heroImageAlt: string;
  voiceBubbleText: string;
  coveredBadgeText: string;
  stakesLine: string;
  stepsAriaLabel: string;
  steps: [HomeStepCard, HomeStepCard, HomeStepCard];
  rolesHeading: string;
  rolesAriaLabel: string;
  roles: HomeRoleButton[];
  closingLine: string;
}

export const HOME_COPY: Record<HomeLocale, HomeCopy> = {
  en: {
    langName: "English",
    htmlLang: "en",
    pageTitle: "ViDi · Morning Shift Coverage",
    splashAriaLabel: "ViDi introduction",
    splashLine: "Your shift won't go uncovered.",
    skipLabel: "Skip",
    languageLabel: "Language",
    headline: "Who’s covering today?",
    lead: "When a worker can’t come in, ViDi calmly finds a qualified replacement and shows you who agreed to cover.",
    startDemo: "Start the demo",
    tryDuration: "Try it in 3 minutes",
    heroImageAlt: "A fabrication shop worker checking her phone beside a workbench.",
    voiceBubbleText: "I can't come tomorrow morning",
    coveredBadgeText: "Meena agreed to cover",
    stakesLine: "Without cover, a shift sits empty.",
    stepsAriaLabel: "How ViDi works",
    steps: [
      {
        key: "speak",
        title: "Speak",
        body: "Ravi says in Tamil that he can’t come in for the morning shift.",
      },
      {
        key: "confirm",
        title: "Confirm",
        body: "He checks the shift details and confirms before anything is saved.",
      },
      {
        key: "covered",
        title: "Covered",
        body: "Meena accepts the offer and you see the shift covered right away.",
      },
    ],
    rolesHeading: "Open any screen directly",
    rolesAriaLabel: "Role screens",
    roles: [
      { key: "ravi", href: "/worker/ravi", label: "Ravi", role: "Reports absence" },
      { key: "meena", href: "/worker/meena", label: "Meena", role: "1st replacement" },
      { key: "arjun", href: "/worker/arjun", label: "Arjun", role: "2nd replacement" },
      { key: "owner", href: "/owner", label: "Owner", role: "Shop overview" },
    ],
    closingLine: "Know who is covering before the morning shift starts.",
  },
  ta: {
    langName: "தமிழ்",
    htmlLang: "ta",
    pageTitle: "ViDi · காலை ஷிப்ட் விவரம்",
    splashAriaLabel: "ViDi அறிமுகம்",
    splashLine: "உங்கள் ஷிப்ட் காலியாக இருக்காது.",
    skipLabel: "தவிர்",
    languageLabel: "மொழி",
    headline: "இன்று ஷிப்டுக்கு யார் வருவாங்க?",
    lead: "ஒரு பணியாளர் வர முடியாதுன்னு சொன்னா, தகுதியான மாற்று ஆளைத் தேடி யார் சம்மதிச்சாங்கன்னு ViDi உடனே காட்டும்.",
    startDemo: "டெமோவைத் தொடங்குங்கள்",
    tryDuration: "3 நிமிடங்களில் முயற்சிக்கலாம்",
    heroImageAlt: "பணிமனை மேசையருகே தன் கைபேசியைப் பார்க்கும் தொழிற்கூடப் பணியாளர்.",
    voiceBubbleText: "நாளை காலை வர முடியாது",
    coveredBadgeText: "மீனா வரச் சம்மதித்தார்",
    stakesLine: "மாற்று ஆள் இல்லாவிட்டால் ஷிப்ட் காலியாகிவிடும்.",
    stepsAriaLabel: "ViDi செயல்படும் விதம்",
    steps: [
      {
        key: "speak",
        title: "பேசுங்கள்",
        body: "ரவி காலை ஷிப்டுக்கு வர முடியாதுன்னு தமிழில் சொல்வார்.",
      },
      {
        key: "confirm",
        title: "உறுதிப்படுத்துங்கள்",
        body: "பதிவாகும் முன் ஷிப்ட் விவரங்களைப் பார்த்து உறுதி செய்வார்.",
      },
      {
        key: "covered",
        title: "நிரம்பியது",
        body: "மீனா சம்மதித்ததும் ஷிப்ட் நிரம்பியதை உடனே பார்க்கலாம்.",
      },
    ],
    rolesHeading: "நேரடியாகப் பக்கத்தைத் திறக்க",
    rolesAriaLabel: "பங்கு பக்கங்கள்",
    roles: [
      { key: "ravi", href: "/worker/ravi", label: "ரவி", role: "விடுப்பு அறிவிக்க" },
      { key: "meena", href: "/worker/meena", label: "மீனா", role: "முதல் மாற்று" },
      { key: "arjun", href: "/worker/arjun", label: "அர்ஜுன்", role: "இரண்டாம் மாற்று" },
      { key: "owner", href: "/owner", label: "உரிமையாளர்", role: "கடை விவரம்" },
    ],
    closingLine: "காலை வேலை தொடங்கும் முன் யார் வருகிறார்கள் என்று உறுதியாகத் தெரிந்துகொள்ளுங்கள்.",
  },
  hi: {
    langName: "हिन्दी",
    htmlLang: "hi",
    pageTitle: "ViDi · सुबह की शिफ्ट",
    splashAriaLabel: "ViDi परिचय",
    splashLine: "आपकी शिफ्ट खाली नहीं रहेगी।",
    skipLabel: "आगे बढ़ें",
    languageLabel: "भाषा",
    headline: "आज की शिफ्ट कौन संभालेगा?",
    lead: "जब कोई कर्मचारी न आ पाए, तो ViDi सही विकल्प ढूँढता है और आपको दिखाता है कि किसने आने की हामी भरी।",
    startDemo: "डेमो शुरू करें",
    tryDuration: "3 मिनट में आज़माएँ",
    heroImageAlt: "वर्कबेंच के पास अपना फ़ोन देखती हुई फ़ैब्रिकेशन शॉप की कर्मचारी।",
    voiceBubbleText: "कल सुबह नहीं आ पाऊँगा",
    coveredBadgeText: "मीना ने हामी भरी",
    stakesLine: "बदले में कोई न आए, तो शिफ्ट खाली रह जाती है।",
    stepsAriaLabel: "ViDi कैसे काम करता है",
    steps: [
      {
        key: "speak",
        title: "बोलें",
        body: "रवि तमिल में बताता है कि वह सुबह की शिफ्ट में नहीं आ पाएगा।",
      },
      {
        key: "confirm",
        title: "पक्का करें",
        body: "कुछ भी दर्ज होने से पहले वह शिफ्ट की जानकारी देखकर पक्का करता है।",
      },
      {
        key: "covered",
        title: "शिफ्ट भरी",
        body: "मीना के हाँ करते ही आपको शिफ्ट भरी हुई दिखती है।",
      },
    ],
    rolesHeading: "सीधे कोई भी स्क्रीन खोलें",
    rolesAriaLabel: "भूमिका स्क्रीन",
    roles: [
      { key: "ravi", href: "/worker/ravi", label: "रवि", role: "छुट्टी की सूचना" },
      { key: "meena", href: "/worker/meena", label: "मीना", role: "पहला विकल्प" },
      { key: "arjun", href: "/worker/arjun", label: "अर्जुन", role: "दूसरा विकल्प" },
      { key: "owner", href: "/owner", label: "मालिक", role: "दुकान का हाल" },
    ],
    closingLine: "सुबह काम शुरू होने से पहले जान लें कि शिफ्ट कौन संभाल रहा है।",
  },
};

export const HOME_LOCALES: Array<{ code: HomeLocale; label: string }> = [
  { code: "en", label: "English" },
  { code: "ta", label: "தமிழ்" },
  { code: "hi", label: "हिन्दी" },
];

export function isHomeLocale(value: string | null | undefined): value is HomeLocale {
  return value === "en" || value === "ta" || value === "hi";
}
