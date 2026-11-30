import type { Metadata } from "next";
import HomeFrontDoor from "@/components/HomeFrontDoor";

export const metadata: Metadata = {
  title: "ViDi · Morning Shift Coverage",
  description: "Report your absence in Tamil and see who accepts your shift.",
};

const PRE_HYDRATION_SCRIPT = `
(function() {
  try {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var seen = localStorage.getItem('vidi_splash_seen') === '1';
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

export default function HomePage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PRE_HYDRATION_SCRIPT }} />
      <HomeFrontDoor />
    </>
  );
}
