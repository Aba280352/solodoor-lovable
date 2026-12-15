/**
 * Builds the list of every locality in Israel for the installation field, and marks the ones inside the installation areas.
 *
 *   node scripts/build-localities.cjs
 *
 * Source: the Ministry of the Interior list of localities on data.gov.il (the official names).
 * Output: src/components/solodoor/shop/localities.json, rows of [name, 1 when Solodoor installs there, else 0].
 *
 * Which places are inside: the client's own list, place by place, in src/components/solodoor/shop/install-areas.json
 * ("regular"). A locality that is not named there is outside, however near it is: the site then sends the customer to
 * WhatsApp to ask. To change an area, edit that file and run the script again. The script stops when a name in the list
 * matches no official locality, so a spelling that differs from the official one has to be added to OFFICIAL below.
 *
 * Client, 2026-12-14: the areas were sub-districts until now; from this date they are the client's list of places.
 */
const fs = require("fs");
const path = require("path");

const SOURCE = "https://data.gov.il/api/3/action/datastore_search?resource_id=5c78e9fa-c2e2-4771-93ff-7f400a12f7ba&limit=3000";
const SHOP = path.join(__dirname, "..", "src", "components", "solodoor", "shop");
const OUT = path.join(SHOP, "localities.json");
const AREAS = JSON.parse(fs.readFileSync(path.join(SHOP, "install-areas.json"), "utf8"));

/** Names in the client's list that the official list spells differently, or splits in two. */
const OFFICIAL = {
  "יקנעם המושבה": ["יקנעם (מושבה)"],
  "לוחמי הגטאות": ["לוחמי הגיטאות"],
  בנימינה: ["בנימינה-גבעת עדה"],
  "גבעת עדה": ["בנימינה-גבעת עדה"],
  "באקה אל גרבייה": ["באקה אל-גרביה"],
  "כפר חסידים": ["כפר חסידים א'", "כפר חסידים ב'"],
  "מעיין צבי": ["מעין צבי"],
};

/** Parts of a city, not localities of their own: the city is in the list, and install-areas.ts knows them as its other names. */
const INSIDE_A_CITY = new Set(["קריית חיים", "קריית שמואל"]);

/** The same as placeKey in install-areas.ts. */
const placeKey = (text) =>
  text
    .replace(/[־\-–_.,()/]/g, " ")
    .replace(/[֑-ׇ]/g, "")
    .replace(/["'`׳״]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^| )קריית/g, "$1קרית")
    .replace(/זיכרון/g, "זכרון")
    .replace(/(^| )יוקנ/g, "$1יקנ")
    .replace(/פתח תקוה/g, "פתח תקווה");
const withoutBrackets = (name) => name.replace(/\s*\(.*?\)\s*/g, " ");

(async () => {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`data.gov.il answered ${res.status}`);
  const records = (await res.json()).result.records;
  const names = [...new Set(records.map((r) => String(r["שם_ישוב"]).trim()).filter((n) => n && n !== "לא רשום"))];

  // Spelling key to the official names it can mean. A full name wins: "טמרה" is the city, not "טמרה (יזרעאל)".
  // Without one, the names that differ only by what is in brackets all count (a kibbutz and a moshav of one name).
  const exact = new Map();
  const loose = new Map();
  for (const name of names) {
    exact.set(placeKey(name), [name]);
    const k = placeKey(withoutBrackets(name));
    loose.set(k, [...(loose.get(k) || []), name]);
  }
  const byKey = { get: (k) => exact.get(k) || loose.get(k) };

  const inside = new Set();
  const missing = [];
  for (const area of AREAS.regular) {
    for (const place of area.places) {
      if (INSIDE_A_CITY.has(place)) continue;
      const found = OFFICIAL[place] || byKey.get(placeKey(place));
      if (!found || found.some((n) => !names.includes(n))) missing.push(`${place} (${area.name})`);
      else found.forEach((n) => inside.add(n));
    }
  }
  if (missing.length) throw new Error(`no official locality for: ${missing.join("; ")}`);

  // A place the client wants checked first must not be inside by another route.
  const clash = AREAS.onRequest.flatMap((group) => group.places).filter((place) => (byKey.get(placeKey(place)) || []).some((n) => inside.has(n)));
  if (clash.length) throw new Error(`both regular and on request: ${clash.join(", ")}`);

  const list = names.sort((a, b) => a.localeCompare(b, "he")).map((name) => [name, inside.has(name) ? 1 : 0]);
  fs.writeFileSync(OUT, JSON.stringify(list) + "\n");
  console.log(`${list.length} localities written to ${path.relative(process.cwd(), OUT)}, ${inside.size} inside the installation areas`);
  console.log([...inside].sort((a, b) => a.localeCompare(b, "he")).join(", "));
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
