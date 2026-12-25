export type PlaystyleCategory =
  | "ball_control_pace"
  | "finishing"
  | "passing"
  | "defending"
  | "physical"
  | "goalkeeping";

export interface PlaystyleInfo {
  id: string;
  name: string;
  category: PlaystyleCategory;
  descEn: string;
  descAr: string;
}

export const PLAYSTYLE_CATEGORY_LABELS: Record<PlaystyleCategory, { en: string; ar: string }> = {
  ball_control_pace: { en: "Ball control & pace", ar: "التحكم والسرعة" },
  finishing: { en: "Finishing", ar: "الإنهاء والتسديد" },
  passing: { en: "Passing", ar: "التمرير" },
  defending: { en: "Defending", ar: "الدفاع" },
  physical: { en: "Physical", ar: "البدني" },
  goalkeeping: { en: "Goalkeeping", ar: "حراسة المرمى" },
};

/**
 * Verified FC Mobile PlayStyles (source: https://fcmdatabase.com/playstyles).
 */
export const PLAYSTYLE_GUIDE: PlaystyleInfo[] = [
  // Ball control & pace
  {
    id: "PLAYSTYLE_SPEED_DRIBBLER",
    name: "Rapid",
    category: "ball_control_pace",
    descEn: "More explosive acceleration for sprint dribbles and knock-ons.",
    descAr: "تسارع انفجاري أقوى أثناء الجري بالكرة والانطلاقات السريعة.",
  },
  {
    id: "PLAYSTYLE_TRICKSTER",
    name: "Trickster",
    category: "ball_control_pace",
    descEn: "More effectively performs skill moves and beats defenders in 1v1 situations.",
    descAr: "فعالية أعلى في المهارات وتجاوز المدافعين في مواقف 1 ضد 1.",
  },

  // Finishing
  {
    id: "PLAYSTYLE_CLINICAL_FINISHER",
    name: "Clinical Finisher",
    category: "finishing",
    descEn: "Accurately places the ball in the net from close to mid-range shooting distance.",
    descAr: "دقة عالية في وضع الكرة في المرمى من المسافات القريبة والمتوسطة.",
  },
  {
    id: "PLAYSTYLE_PENALTY_EXPERT",
    name: "Penalty Expert",
    category: "finishing",
    descEn: "Exceptional accuracy at penalty kicks.",
    descAr: "دقة استثنائية في تسديد ركلات الجزاء.",
  },
  {
    id: "PLAYSTYLE_POWER_SHOT",
    name: "Power Shot",
    category: "finishing",
    descEn: "Takes powerful shots with high precision.",
    descAr: "تسديدات قوية جداً بدقة عالية.",
  },
  {
    id: "PLAYSTYLE_FINESSE_SHOT",
    name: "Finesse Expert",
    category: "finishing",
    descEn: "Curls finesse shots past the keeper with great accuracy.",
    descAr: "تسديدات مقوّسة (R2/Finesse) تتجاوز الحارس بدقة عالية.",
  },
  {
    id: "PLAYSTYLE_CHIP_MASTER",
    name: "Chip Shot",
    category: "finishing",
    descEn: "Exceptional skill at chipping the goalkeeper.",
    descAr: "مهارة استثنائية في تسديد الكرات الساقطة فوق الحارس.",
  },
  {
    id: "PLAYSTYLE_DEAD_BALL",
    name: "Dead Ball",
    category: "finishing",
    descEn: "Performs direct free kick shooting with great accuracy.",
    descAr: "دقة عالية في تنفيذ الركلات الحرة المباشرة.",
  },

  // Passing
  {
    id: "PLAYSTYLE_TIKI_TAKA",
    name: "Tiki Taka",
    category: "passing",
    descEn: "Performs more accurate and faster ground passes.",
    descAr: "تمريرات أرضية أسرع وأكثر دقة.",
  },
  {
    id: "PLAYSTYLE_BULLET_PASS",
    name: "Bullet Pass",
    category: "passing",
    descEn: "Performs more accurate and faster driven ground passes.",
    descAr: "تمريرات أرضية قوية وسريعة بدقة أعلى.",
  },
  {
    id: "PLAYSTYLE_WHIPPED_CROSSER",
    name: "Whipped Cross",
    category: "passing",
    descEn: "Performs high-speed whipped crosses into the box.",
    descAr: "عرضيات قوية وسريعة إلى داخل منطقة الجزاء.",
  },
  {
    id: "PLAYSTYLE_INCISIVE_THROUGH",
    name: "Incisive Through Pass",
    category: "passing",
    descEn: "Makes defense-splitting through passes for a teammate to run onto.",
    descAr: "تمريرات بينية قاتلة تكسر خط الدفاع لزميل مندفِع.",
  },
  {
    id: "PLAYSTYLE_DRIVEN_LOB_THROUGH",
    name: "Driven Lob Through",
    category: "passing",
    descEn: "Performs accurate lobbed through passes to teammates.",
    descAr: "تمريرات بينية ساقطة (Lob) دقيقة للزملاء.",
  },

  // Defending
  {
    id: "PLAYSTYLE_STAND_TACKLE_MASTER",
    name: "Anticipate",
    category: "defending",
    descEn: "Higher stand tackle proficiency and success rate.",
    descAr: "قدرة ونسبة نجاح أعلى في التدخلات الوقوفية (Stand Tackle).",
  },
  {
    id: "PLAYSTYLE_HARD_TACKLE_MASTER",
    name: "Guardian",
    category: "defending",
    descEn: "Higher hard tackle proficiency and success rate.",
    descAr: "قدرة ونسبة نجاح أعلى في التدخلات القوية.",
  },
  {
    id: "PLAYSTYLE_AERIAL_DEFENSE",
    name: "Precision Header",
    category: "defending",
    descEn: "Exceptional performance when heading the ball.",
    descAr: "أداء استثنائي في الكرات الرأسية.",
  },
  {
    id: "PLAYSTYLE_SLIDE_TACKLE",
    name: "Slide Tackle",
    category: "defending",
    descEn: "Known for often performing slide tackles.",
    descAr: "متخصص في التدخلات بالانزلاق (Slide Tackle).",
  },

  // Physical
  {
    id: "PLAYSTYLE_INTIMIDATOR",
    name: "Bruiser",
    category: "physical",
    descEn: "Greater strength during physical battles, protecting the ball or contesting jostles.",
    descAr: "قوة بدنية أكبر في الالتحامات وحماية الكرة ومنافسة الخصم.",
  },
  {
    id: "PLAYSTYLE_ACCELERATOR",
    name: "Accelerator",
    category: "physical",
    descEn: "Quick burst of speed when accelerating without the ball.",
    descAr: "دفعة سرعة خاطفة عند الانطلاق بدون كرة.",
  },
  {
    id: "PLAYSTYLE_RELENTLESS_STAMINA",
    name: "Relentless",
    category: "physical",
    descEn: "Great stamina and able to make many runs without getting tired easily.",
    descAr: "لياقة عالية وقدرة على الجري المتكرر دون تعب سريع.",
  },

  // Goalkeeping
  {
    id: "PLAYSTYLE_DEFLECTOR",
    name: "Deflector",
    category: "goalkeeping",
    descEn: "Goalkeeper deflects the ball far, wide and into safer areas.",
    descAr: "الحارس يبعد الكرات بعيداً وإلى مناطق آمنة على الأطراف.",
  },
  {
    id: "PLAYSTYLE_SUPER_RUSH",
    name: "Rush Out",
    category: "goalkeeping",
    descEn: "Goalkeeper quickly rushes out of goal to pressure the opponent.",
    descAr: "الحارس يخرج بسرعة من مرماه للضغط على المهاجم.",
  },
];

const BY_ID = new Map(PLAYSTYLE_GUIDE.map((p) => [p.id, p]));
const BY_NAME = new Map(PLAYSTYLE_GUIDE.map((p) => [p.name.toLowerCase(), p]));

/** Finds verified PlayStyle description by internal id (with/without level suffix) or display name. */
export function getPlaystyleInfo(idOrName: string): PlaystyleInfo | undefined {
  const clean = idOrName.trim();
  const base = clean.replace(/_[0-3]$/, "");
  return BY_ID.get(base) ?? BY_NAME.get(clean.replace(/\++$/, "").trim().toLowerCase());
}
