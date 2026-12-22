/**
 * Where Solodoor installs doors, and how long it takes.
 * The places are the client's own list, in install-areas.json: "regular" are the places an installation can be ordered
 * for on the site, "onRequest" the places the installer comes to only after a check, "outside" the parts of the
 * country beyond the regular area. Any place that is not regular sends the customer to WhatsApp to ask; nothing else
 * is blocked, and the wallpaper itself ships everywhere.
 * Which locality is inside is decided by `localities.json` (every locality in Israel, built from the same list by
 * scripts/build-localities.cjs: run it after changing install-areas.json).
 */
import areas from "./install-areas.json";

export interface InstallArea {
  name: string;
  /** The places as the terms print them. */
  places: string;
}

/** "א, ב וג": the way a list of places reads in a sentence. */
const hebrewList = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ו${items[items.length - 1]}`);

export const INSTALL_AREAS: InstallArea[] = areas.regular.map((area) => ({ name: area.name, places: hebrewList(area.places) }));

/** Places the installer does not come to as a matter of course: the site takes no installation order there, the customer asks first. */
export const INSTALL_ON_REQUEST = hebrewList(areas.onRequest.flatMap((group) => group.places));

/** The parts of the country beyond the regular installation area, as the terms print them. */
export const INSTALL_OUTSIDE = areas.outside.join("; ");

export const INSTALL_DAYS = 14;

/** Shown with a WhatsApp button (InstallAskLink) for a place that is not in the regular areas. */
export const INSTALL_CITY_BAD = "ההתקנה באזור הזה נעשית בתיאום מראש. כתבו לנו בווצאפ ונבדוק אפשרות הגעה. את הטפט עצמו אפשר להזמין כבר עכשיו להתקנה עצמית, עם משלוח לכל הארץ.";
export const INSTALL_CITY_EMPTY = "יש לבחור עיר או יישוב להתקנה מהרשימה, או להסיר את ההתקנה מההזמנה.";
/** Shown with the same WhatsApp button: a place we do not know is asked about too, never a dead end. */
export const INSTALL_CITY_UNKNOWN = "לא מצאנו את היישוב ברשימה. בחרו אותו מהרשימה שנפתחת בהקלדה, או כתבו לנו בווצאפ ונבדוק אפשרות התקנה.";

/** One locality: its name, and 1 when Solodoor installs there. */
export type LocalityRow = [name: string, inArea: 0 | 1];

/** Spelling that does not matter: quotes, hyphens, niqqud, extra spaces and the two common spellings of "קרית". */
export function placeKey(text: string): string {
  return text
    // Before the niqqud: the Hebrew hyphen sits in the same range, and it parts two words.
    .replace(/[־\-–_.,()/]/g, " ")
    .replace(/[֑-ׇ]/g, "")
    .replace(/["'`׳״]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^| )קריית/g, "$1קרית")
    .replace(/זיכרון/g, "זכרון")
    .replace(/(^| )יוקנ/g, "$1יקנ")
    .replace(/פתח תקוה/g, "פתח תקווה");
}

const withoutBrackets = (name: string) => name.replace(/\s*\(.*?\)\s*/g, " ");

/** Names people use that are not the official one. Keys and values are already `placeKey`s. */
const ALIASES: Record<string, string> = {
  "תל אביב": "תל אביב יפו",
  יפו: "תל אביב יפו",
  "ת א": "תל אביב יפו",
  תא: "תל אביב יפו",
  "פ ת": "פתח תקווה",
  ראשלצ: "ראשון לציון",
  "ראשל צ": "ראשון לציון",
  ראשון: "ראשון לציון",
  מודיעין: "מודיעין מכבים רעות",
  "מכבים רעות": "מודיעין מכבים רעות",
  "פרדס חנה": "פרדס חנה כרכור",
  כרכור: "פרדס חנה כרכור",
  בנימינה: "בנימינה גבעת עדה",
  "גבעת עדה": "בנימינה גבעת עדה",
  מעלות: "מעלות תרשיחא",
  תרשיחא: "מעלות תרשיחא",
  "נצרת עילית": "נוף הגליל",
  "שפר עם": "שפרעם",
  קדימה: "קדימה צורן",
  צורן: "קדימה צורן",
  "כוכב יאיר": "כוכב יאיר צור יגאל",
  "צור יגאל": "כוכב יאיר צור יגאל",
  יהוד: "יהוד מונוסון",
  מונוסון: "יהוד מונוסון",
  // Parts of Haifa that people name as their town.
  "קרית חיים": "חיפה",
  "קרית שמואל": "חיפה",
  יקנעם: "יקנעם עילית",
  "יקנעם המושבה": "יקנעם מושבה",
  "כפר חסידים": "כפר חסידים א",
  "מעיין צבי": "מעין צבי",
  "לוחמי הגטאות": "לוחמי הגיטאות",
  "באקה אל גרבייה": "באקה אל גרביה",
  באקה: "באקה אל גרביה",
  "אום אל פאחם": "אום אל פחם",
  סכנין: "סחנין",
  "כפר הורדים": "כפר ורדים",
  "כפר הוורדים": "כפר ורדים",
};

/** The "ask first" places as keys: some, like משגב, are a region and not in the list of localities. */
const ON_REQUEST = new Set(areas.onRequest.flatMap((group) => group.places.map(placeKey)));

const FLAGS = new WeakMap<LocalityRow[], Map<string, number>>();

/** Spelling key to 1 when installed there, built once per list. */
function flagsFor(rows: LocalityRow[]): Map<string, number> {
  let flags = FLAGS.get(rows);
  if (!flags) {
    flags = new Map();
    for (const [name, inArea] of rows) {
      for (const k of new Set([placeKey(name), placeKey(withoutBrackets(name))])) flags.set(k, (flags.get(k) ?? 0) | inArea);
    }
    FLAGS.set(rows, flags);
  }
  return flags;
}

export type InstallCityStatus = "loading" | "empty" | "ok" | "bad" | "unknown";

/** Whether the typed place is a known locality, and if so whether Solodoor installs there. */
export function checkInstallCity(rows: LocalityRow[] | null, text: string): InstallCityStatus {
  const key = placeKey(text);
  if (!key) return "empty";
  if (!rows) return "loading";
  const flags = flagsFor(rows);
  const flag = flags.get(key) ?? flags.get(ALIASES[key] ?? "");
  if (flag === undefined) return ON_REQUEST.has(key) ? "bad" : "unknown";
  return flag ? "ok" : "bad";
}

/** The localities to offer while typing: those starting with what was typed first, then those containing it. */
export function suggestLocalities(rows: LocalityRow[], text: string, limit = 8): string[] {
  const key = placeKey(text);
  if (!key) return [];
  const starts: string[] = [];
  const contains: string[] = [];
  for (const [name] of rows) {
    const full = placeKey(name);
    if (full.startsWith(key)) starts.push(name);
    else if (full.includes(` ${key}`) || full.includes(key)) contains.push(name);
  }
  return [...starts, ...contains].slice(0, limit);
}
