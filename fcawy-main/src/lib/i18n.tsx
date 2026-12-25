import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ar" | "en";

const dict = {
  appName: { ar: "FC موبايل هَب", en: "FC Mobile Hub" },
  home: { ar: "الرئيسية", en: "Home" },
  players: { ar: "اللاعبين", en: "Players" },
  compare: { ar: "مقارنة", en: "Compare" },
  codes: { ar: "الأكواد", en: "Codes" },
  coach: { ar: "الكوتش", en: "Coach" },
  leaks: { ar: "تسريبات", en: "Leaks" },
  reddit: { ar: "ريديت", en: "Reddit" },
  news: { ar: "الأخبار", en: "News" },
  ovrCalc: { ar: "حاسبة OVR", en: "OVR Calculator" },
  search: { ar: "ابحث عن لاعب...", en: "Search a player..." },
  allPositions: { ar: "كل المراكز", en: "All positions" },
  loadMore: { ar: "تحميل المزيد", en: "Load more" },
  loading: { ar: "جاري التحميل...", en: "Loading..." },
  coachThinking: { ar: "الكوتش بيفكر ويدوّر في المصادر...", en: "Coach is thinking and checking sources..." },
  coachSlow: { ar: "البحث عن اللاعبين والأحداث ممكن ياخد ثواني زيادة.", en: "Checking players and events can take a few extra seconds." },
  activeCodes: { ar: "أكواد شغالة", en: "Active codes" },
  expiredCodes: { ar: "أكواد منتهية", en: "Expired codes" },
  noActive: { ar: "مفيش أكواد شغالة دلوقتي، هنبلغك أول ما ينزل كود جديد.", en: "No active codes right now — we'll alert you when one drops." },
  redeem: { ar: "استبدال", en: "Redeem" },
  copied: { ar: "اتنسخ الكود! حطه في صفحة الاستبدال", en: "Code copied! Paste it on the redeem page" },
  newCode: { ar: "كود جديد!", en: "New code!" },
  enableAlerts: { ar: "فعّل التنبيهات", en: "Enable alerts" },
  alertsOn: { ar: "التنبيهات شغالة", en: "Alerts on" },
  addCompare: { ar: "قارن", en: "Compare" },
  inCompare: { ar: "في المقارنة", en: "In compare" },
  upgrade: { ar: "طوّر اللاعب", en: "Upgrade player" },
  maxOut: { ar: "ماكس", en: "Max out" },
  reset: { ar: "إعادة", en: "Reset" },
  rank: { ar: "الرانك", en: "Rank" },
  training: { ar: "مستوى التدريب", en: "Training level" },
  approx: { ar: "الرانك بيزوّد الـ OVR فقط (+1 لكل رانك) ويفتح Skill Points. التدريب (0–30) بيزوّد كل طاقة حسب مركز اللاعب (معادلة RenderZ)، والـ Core Skills بتتحسب منفصلة في تحليل اللاعب.", en: "Rank Up only increases OVR (+1 per rank) and unlocks Skill Points. Training (0–30) scales each face stat by position (RenderZ formula); Core Skills are separate in Player Analysis." },
  pickTwo: { ar: "اختار لاعبين من صفحة اللاعبين واضغط قارن", en: "Pick players from the Players tab and tap Compare" },
  clear: { ar: "مسح", en: "Clear" },
  shards: { ar: "شاردز", en: "Shards" },
  starSigning: { ar: "سعر Star Signing", en: "Star Signing price" },
  tradable: { ar: "قابل للبيع في السوق", en: "Auctionable" },
  untradable: { ar: "غير قابل للبيع", en: "Untradable" },
  askCoach: { ar: "اسأل الكوتش أي حاجة عن تشكيلتك...", en: "Ask the coach anything about your squad..." },
  attachSquad: { ar: "ارفع صورة التشكيلة", en: "Upload squad screenshot" },
  send: { ar: "إرسال", en: "Send" },
  stop: { ar: "إيقاف", en: "Stop" },
  coachIntro: { ar: "ارفع صورة تشكيلتك أو اسأل عن لاعبين، مراكز، أو ديفيجن، وهقولك تغير إيه.", en: "Upload your squad or ask about players, positions or divisions — I'll tell you what to change." },
  squadOvr: { ar: "OVR التشكيلة", en: "Squad OVR" },
  playerOvrNeeded: { ar: "OVR لاعبين محتاجه للرقم الجاي", en: "Player OVR needed for next" },
  rankNeeded: { ar: "رانك محتاجه للرقم الجاي", en: "Rank-ups needed for next" },
  formation: { ar: "الخطة", en: "Formation" },
  bench: { ar: "الاحتياط", en: "Bench" },
  badges: { ar: "بادجات OVR", en: "OVR badges" },
  fillTarget: { ar: "عايز توصل لكام؟", en: "Target squad OVR" },
  latestCards: { ar: "أحدث الكروت", en: "Latest cards" },
  starSignings: { ar: "أحدث Star Signings", en: "Latest Star Signings" },
  followX: { ar: "تابع MadridistaaFC على X", en: "Follow MadridistaaFC on X" },
  shorts: { ar: "شورتس يوتيوب", en: "YouTube Shorts" },
  facebook: { ar: "فيسبوك", en: "Facebook" },
  watch: { ar: "شاهد الفيديو", en: "Watch video" },
  openGroup: { ar: "افتح الجروب", en: "Open group" },
  groupNote: { ar: "فيسبوك مش بيسمح بعرض بوستات الجروبات برا الموقع.", en: "Facebook doesn't allow showing group posts outside its site." },
  quickLinks: { ar: "اختصارات", en: "Shortcuts" },
  seeAll: { ar: "عرض الكل", en: "See all" },
  error: { ar: "حصلت مشكلة في التحميل، جرب تاني.", en: "Couldn't load, try again." },
} as const;

type Key = keyof typeof dict;
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>({
  lang: "ar",
  setLang: () => {},
  t: (k) => dict[k].ar,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("ar");
  useEffect(() => {
    const saved = localStorage.getItem("lang");
    if (saved === "en" || saved === "ar") setLang(saved);
  }, []);
  useEffect(() => {
    localStorage.setItem("lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[k][lang] }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
