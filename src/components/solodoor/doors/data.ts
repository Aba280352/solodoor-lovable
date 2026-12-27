import type { Product } from "../data";

/** Content for the "ציפוי דלתות" landing page (built for paid search traffic). */

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}.webp`;

export const doorsSeo = {
  title: "ציפוי דלתות פלדלת בהתקנה | חידוש דלת כניסה | סולודור",
  description:
    "ציפוי דלת פלדלת וחידוש דלת כניסה בציפוי פולימרי עבה ועמיד, עם הגנה מפני שריטות ודהיית צבע. מעל 150 עיצובים, עם אפשרות להתקנה מקצועית בבית הלקוח, מצפון ועד דרום.",
};

/** The same entrance door in each coating. `swatch` is where the door surface sits in the photo. */
export const doorFinishes = [
  { name: "אבן בהירה", img: img("use-door-durable") },
  { name: "טיח אפור פחם", img: img("var-door-charcoal") },
  { name: "ירוק פיסטוק", img: img("var-door-green") },
  { name: "כחול מעושן", img: img("var-door-blue") },
  { name: "דמוי נירוסטה", img: img("var-door-steel") },
];

/**
 * Hotspots on the door photo. `x` and `y` are percentages of the image, measured
 * from its left and top edges; all five finishes share the same framing.
 */
export const doorHotspots = [
  {
    x: 56,
    y: 24,
    title: "ציפוי פולימרי עבה ועמיד",
    text: "ציפוי איכותי בתוספת שכבת הגנה מפני שריטות ודהיית צבע, שמחזיק בשימוש יומיומי.",
  },
  {
    x: 38,
    y: 53,
    title: "הידית והעינית חוזרות למקום",
    text: "מפרקים את הידית והעינית לפני ההדבקה ומחזירים אותן בסיום, כך שהציפוי יוצא חלק ורציף.",
  },
  {
    x: 64,
    y: 87,
    title: "פינות וקצוות מדויקים",
    text: "חיתוך מדויק בפינות הדלת וגימור נקי בקצוות. התקנה מדויקת ומקצועית בבית שלכם.",
  },
];

export const doorsTrust = ["מעל 150 עיצובים ייחודיים", "התקנה בבית הלקוח", "שירות מצפון ועד דרום"];

/* ───────────── Quote block ───────────── */

/** The number published on the current site. */
export const DOORS_PHONE = "054-8999-961";
export const DOORS_PHONE_HREF = "tel:0548999961";

export const quoteSteps = [
  {
    title: "משאירים פרטים או שולחים תמונה",
    text: "משאירים שם וטלפון, או שולחים לנו תמונה של הדלת בווצאפ. חוזרים אליכם בהקדם.",
  },
  {
    title: "בוחרים עיצוב",
    text: "מעל 150 עיצובים ייחודיים. שולחים לכם דוגמאות בווצאפ עד שמוצאים את הגוון המדויק.",
  },
  {
    title: "מתקינים אצלכם בבית",
    text: "התקנה מדויקת ומקצועית, עם גימור נקי בפינות ובקצוות של הדלת.",
  },
];

export const doorTypes = ["דלת כניסה", "דלת פנים", "כמה דלתות"];

/* ───────────── Process (scroll sequence) ───────────── */

/** Frames of the coating animation, in public/images/door-process/. */
export const PROCESS_FRAME_COUNT = 96;
export const processFrame = (i: number) =>
  `${import.meta.env.BASE_URL}images/door-process/${String(i + 1).padStart(3, "0")}.webp`;

/** `from` is the scroll progress (0 to 1) at which the step takes over. */
export const processSteps = [
  {
    from: 0,
    title: "שולחים תמונה ובוחרים עיצוב",
    text: "שולחים לנו תמונה של הדלת, מקבלים הצעת מחיר ובוחרים גוון מתוך מעל 150 עיצובים.",
  },
  {
    from: 0.15,
    title: "מפרקים ידית ועינית",
    text: "מגיעים אליכם הביתה, מפרקים את הידית והעינית ומנקים את הדלת לקראת ההדבקה.",
  },
  {
    from: 0.4,
    title: "מדביקים את הציפוי",
    text: "ציפוי פולימרי עבה ועמיד נמתח על הדלת מלמעלה עד למטה, בלי בועות ובלי חיבורים.",
  },
  {
    from: 0.82,
    title: "גימור והרכבה מחדש",
    text: "חיתוך מדויק בפינות ובקצוות, הידית והעינית חוזרות למקום, ויש לכם דלת חדשה.",
  },
];

/* ───────────── About ───────────── */

export const aboutImages = {
  main: img("ba-door2-after"),
  detail: img("ba-door1-after"),
};

/** Figures quoted on the current site (years as written there; review count from Google). */
export const aboutFigures = [
  { value: "6", label: "שנים של סולודור" },
  { value: "10", label: "שנות ניסיון בתחום" },
  { value: "150+", label: "עיצובים ייחודיים" },
  { value: "52", label: "ביקורות בגוגל" },
];

export const aboutServices = "ציפוי מטבחים, מקררים, ארונות חשמל, ארונות בגדים, שיש, קירות ומעליות";

/* ───────────── Before / after ───────────── */

/**
 * Real SOLODOOR door jobs, cut from the before/after photos on the current site.
 * The two photos of each door were taken separately, so they line up only roughly.
 */
export const doorsBeforeAfter = [
  { name: "דלת במראה אלון טבעי", desc: "מחום כהה לאלון בהיר עם פסי אלומיניום" },
  { name: "דלת אפורה עם פסים", desc: "מעץ שרוט לאפור מט עם פסים אלכסוניים" },
  { name: "דלת שחור מט", desc: "מחום ישן לשחור מט עם ידית מוט ארוכה" },
  { name: "דלת לבנה קלאסית", desc: "מחום דהוי ללבן נקי עם מסגרות" },
  { name: "דלת כחול לילה", desc: "מבז' ישן לכחול כהה ועמוק" },
].map((pair, i) => ({
  ...pair,
  before: img(`door-ba-${i + 1}-before`),
  after: img(`door-ba-${i + 1}-after`),
}));

