export type HomeLocale = "en" | "ta" | "hi";

export type SpeechSetupStatus = "loading" | "configured" | "missing" | "error";

export interface HomeRoleShortcut {
  key: "ravi" | "meena" | "arjun" | "owner";
  href: string;
  name: string;
  role: string;
}

export interface HomeStepCard {
  number: string;
  title: string;
  body: string;
}

export interface HomeCopy {
  langName: string;
  htmlLang: string;
  pageTitle: string;
  splashAriaLabel: string;
  splashLine: string;
  skipLabel: string;
  languageNavLabel: string;
  eyebrow: string;
  headline: string;
  lead: string;
  startDemo: string;
  speechStatus: Record<SpeechSetupStatus, string>;
  voiceNote: string;
  shortcutsHeading: string;
  shortcuts: HomeRoleShortcut[];
  cardsHeading: string;
  cards: [HomeStepCard, HomeStepCard, HomeStepCard];
}

export const HOME_COPY: Record<HomeLocale, HomeCopy> = {
  en: {
    langName: "English",
    htmlLang: "en",
    pageTitle: "ViDi · Morning Shift Coverage",
    splashAriaLabel: "ViDi introduction",
    splashLine: "Today’s shift.",
    skipLabel: "Skip",
    languageNavLabel: "Choose display language",
    eyebrow: "Demo shop · Morning shift sheet",
    headline: "Who’s covering the morning shift?",
    lead: "Ravi reports he can’t come, and the owner sees who agrees to take his shift.",
    startDemo: "Start the demo",
    speechStatus: {
      loading: "Checking voice setup.",
      configured: "Tamil voice key is set.",
      missing: "Speech key not set. You can try the sample transcript.",
      error: "Couldn’t check voice setup. You can still open the demo.",
    },
    voiceNote: "Live speech in this demo is Tamil.",
    shortcutsHeading: "Jump to a role screen",
    shortcuts: [
      { key: "ravi", href: "/worker/ravi", name: "Ravi", role: "Reports absence" },
      { key: "meena", href: "/worker/meena", name: "Meena", role: "1st offer" },
      { key: "arjun", href: "/worker/arjun", name: "Arjun", role: "2nd offer" },
      { key: "owner", href: "/owner", name: "Owner", role: "Shift board" },
    ],
    cardsHeading: "How the shift gets covered",
    cards: [
      {
        number: "01",
        title: "Tell ViDi.",
        body: "Ravi says in Tamil that he can’t come in.",
      },
      {
        number: "02",
        title: "Check the details.",
        body: "He checks the shift and confirms before his absence is saved.",
      },
      {
        number: "03",
        title: "See who accepts.",
        body: "Meena gets the offer. The owner sees the shift as covered once she accepts.",
      },
    ],
  },
  ta: {
    langName: "தமிழ்",
    htmlLang: "ta",
    pageTitle: "ViDi · காலை ஷிப்ட் விவரம்",
    splashAriaLabel: "ViDi அறிமுகம்",
    splashLine: "இன்றைய ஷிப்ட்",
    skipLabel: "தவிர்",
    languageNavLabel: "திரை மொழியைத் தேர்ந்தெடுக்கவும்",
    eyebrow: "மாதிரி கடை · காலை ஷிப்ட் பதிவேடு",
    headline: "காலை ஷிப்டுக்கு யார் வருவாங்க?",
    lead: "ரவி வர முடியாதுன்னு சொன்னா, அவருக்குப் பதிலா யார் வரச் சம்மதிச்சிருக்காங்கன்னு கடை உரிமையாளர் பார்க்கலாம்.",
    startDemo: "டெமோவைத் தொடங்குங்கள்",
    speechStatus: {
      loading: "குரல் அமைப்பைச் சரிபார்க்கிறது.",
      configured: "தமிழ் குரல் கீ அமைக்கப்பட்டுள்ளது.",
      missing: "குரல் கீ இல்லை. மாதிரி உரையை வைத்து முயற்சி செய்யலாம்.",
      error: "குரல் அமைப்பைச் சரிபார்க்க முடியவில்லை. ஆனாலும் டெமோவைத் திறக்கலாம்.",
    },
    voiceNote: "இந்த டெமோவில் நேரடி குரல் உள்ளீடு தமிழில் செயல்படும்.",
    shortcutsHeading: "நேரடியாகப் பக்கத்தைத் திறக்க",
    shortcuts: [
      { key: "ravi", href: "/worker/ravi", name: "ரவி", role: "விடுப்பு அறிவிக்க" },
      { key: "meena", href: "/worker/meena", name: "மீனா", role: "முதல் அழைப்பு" },
      { key: "arjun", href: "/worker/arjun", name: "அர்ஜுன்", role: "இரண்டாம் அழைப்பு" },
      { key: "owner", href: "/owner", name: "உரிமையாளர்", role: "ஷிப்ட் பலகை" },
    ],
    cardsHeading: "ஷிப்ட் எப்படி நிரம்பும்",
    cards: [
      {
        number: "01",
        title: "பேசிச் சொல்லுங்க",
        body: "ரவி வர முடியாதுன்னு தமிழில் பேசிச் சொல்வார்.",
      },
      {
        number: "02",
        title: "ஷிப்டைச் சரிபாருங்க",
        body: "விடுப்பு பதிவாகும் முன் ஷிப்ட் விவரங்களைப் பார்த்து உறுதிப்படுத்துவார்.",
      },
      {
        number: "03",
        title: "யார் வர்றாங்கன்னு பாருங்க",
        body: "மீனாவுக்கு அழைப்பு போகும். அவர் சம்மதித்ததும் ஷிப்ட் நிரம்பியதை உரிமையாளர் பார்க்கலாம்.",
      },
    ],
  },
  hi: {
    langName: "हिन्दी",
    htmlLang: "hi",
    pageTitle: "ViDi · सुबह की शिफ्ट",
    splashAriaLabel: "ViDi परिचय",
    splashLine: "आज की शिफ्ट",
    skipLabel: "आगे बढ़ें",
    languageNavLabel: "भाषा चुनें",
    eyebrow: "डेमो दुकान · सुबह की शिफ्ट पर्चा",
    headline: "सुबह की शिफ्ट कौन संभालेगा?",
    lead: "रवि बताता है कि वह नहीं आ पाएगा, और दुकान का मालिक देख सकता है कि उसकी जगह आने के लिए कौन तैयार है।",
    startDemo: "डेमो शुरू करें",
    speechStatus: {
      loading: "वॉइस सेटअप की जाँच हो रही है।",
      configured: "तमिल वॉइस की सेट है।",
      missing: "स्पीच की सेट नहीं है। आप सैंपल ट्रांसक्रिप्ट आज़मा सकते हैं।",
      error: "वॉइस सेटअप की जाँच नहीं हो सकी। आप फिर भी डेमो खोल सकते हैं।",
    },
    voiceNote: "इस डेमो में लाइव आवाज़ इनपुट तमिल में है।",
    shortcutsHeading: "सीधे किसी भूमिका की स्क्रीन खोलें",
    shortcuts: [
      { key: "ravi", href: "/worker/ravi", name: "रवि", role: "छुट्टी की सूचना" },
      { key: "meena", href: "/worker/meena", name: "मीना", role: "पहला प्रस्ताव" },
      { key: "arjun", href: "/worker/arjun", name: "अर्जुन", role: "दूसरा प्रस्ताव" },
      { key: "owner", href: "/owner", name: "मालिक", role: "शिफ्ट बोर्ड" },
    ],
    cardsHeading: "काम कैसे आगे बढ़ता है",
    cards: [
      {
        number: "01",
        title: "बोलकर बताएँ",
        body: "रवि तमिल में बोलकर बताता है कि वह आज नहीं आ पाएगा।",
      },
      {
        number: "02",
        title: "शिफ्ट की जानकारी जाँचें",
        body: "छुट्टी दर्ज होने से पहले वह शिफ्ट देखकर पक्का करता है।",
      },
      {
        number: "03",
        title: "देखें किसने हामी भरी",
        body: "मीना को प्रस्ताव मिलता है। उसके हाँ करते ही मालिक को शिफ्ट भरी हुई दिखती है।",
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

