import type { Metadata } from "next";
import HomeFrontDoor from "@/components/HomeFrontDoor";

export const metadata: Metadata = {
  title: "ViDi · Morning Shift Coverage",
  description: "Ravi reports he can’t come, and the owner sees who agrees to take his shift.",
};

const PRE_HYDRATION_SCRIPT = `
(function() {
  try {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var seen = sessionStorage.getItem('vidi_splash_seen') === '1';
    if (reduced || seen) {
      document.documentElement.dataset.vidiSkipSplash = '1';
    }
    var lang = localStorage.getItem('vidi_lang');
    if (lang === 'ta' || lang === 'hi' || lang === 'en') {
      document.documentElement.lang = lang;
      document.documentElement.dataset.vidiLang = lang;
    }
  } catch (e) {}
})();
`;

const SPLASH_LOCALE_SCRIPT = `
(function() {
  try {
    var lang = document.documentElement.dataset.vidiLang;
    if (lang === 'ta') {
      var line = document.getElementById('wl-splash-line');
      var skip = document.getElementById('wl-splash-skip');
      if (line) line.textContent = 'இன்றைய ஷிப்ட்';
      if (skip) skip.textContent = 'தவிர்';
    } else if (lang === 'hi') {
      var line = document.getElementById('wl-splash-line');
      var skip = document.getElementById('wl-splash-skip');
      if (line) line.textContent = 'आज की शिफ्ट';
      if (skip) skip.textContent = 'आगे बढ़ें';
    }
  } catch (e) {}
})();
`;

export default function HomePage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PRE_HYDRATION_SCRIPT }} />
      <HomeFrontDoor />
      <script dangerouslySetInnerHTML={{ __html: SPLASH_LOCALE_SCRIPT }} />
    </>
  );
}
