export type HomeLocale = "en" | "ta" | "hi";

export interface HomeStepCard {
  key: "speak" | "confirm" | "covered";
  title: string;
  body: string;
}

export interface HomeCopy {
  langName: string;
  htmlLang: string;
  pageTitle: string;
  skipLabel: string;
  languageLabel: string;
  headline: string;
  lead: string;
  startDemo: string;
  tryDuration: string;
  heroImageAlt: string;
  stepsAriaLabel: string;
  steps: [HomeStepCard, HomeStepCard, HomeStepCard];
}

export const HOME_COPY: Record<HomeLocale, HomeCopy> = {
  en: {
    langName: "English",
    htmlLang: "en",
    pageTitle: "ViDi · Morning Shift Coverage",
    skipLabel: "Skip",
    languageLabel: "Language",
    headline: "Who’s covering today?",
    lead: "Report your absence in Tamil and see who accepts your shift.",
    startDemo: "Start the demo",
    tryDuration: "Try it in 3 minutes",
    heroImageAlt: "A fabrication shop worker checking her phone beside a workbench.",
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
  },
  ta: {
    langName: "தமிழ்",
    htmlLang: "ta",
    pageTitle: "ViDi · காலை ஷிப்ட் விவரம்",
    skipLabel: "தவிர்",
    languageLabel: "மொழி",
    headline: "இன்று ஷிப்டுக்கு யார் வருவாங்க?",
    lead: "தமிழில் வர முடியாது என்று சொல்லுங்கள்; உங்கள் ஷிப்டுக்கு யார் சம்மதிக்கிறார்கள் என்று பாருங்கள்.",
    startDemo: "டெமோவைத் தொடங்குங்கள்",
    tryDuration: "3 நிமிடங்களில் முயற்சிக்கலாம்",
    heroImageAlt: "பணிமனை மேசையருகே தன் கைபேசியைப் பார்க்கும் தொழிற்கூடப் பணியாளர்.",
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
  },
  hi: {
    langName: "हिन्दी",
    htmlLang: "hi",
    pageTitle: "ViDi · सुबह की शिफ्ट",
    skipLabel: "आगे बढ़ें",
    languageLabel: "भाषा",
    headline: "आज की शिफ्ट कौन संभालेगा?",
    lead: "तमिल में अपनी छुट्टी बताएँ और देखें कि आपकी शिफ्ट के लिए कौन हामी भरता है।",
    startDemo: "डेमो शुरू करें",
    tryDuration: "3 मिनट में आज़माएँ",
    heroImageAlt: "वर्कबेंच के पास अपना फ़ोन देखती हुई फ़ैब्रिकेशन शॉप की कर्मचारी।",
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
