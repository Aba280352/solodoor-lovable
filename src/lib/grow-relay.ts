// Reads a payment report that Grow sends after a payment and decides whether morning should hear about it.
// No imports on purpose: the server handler (grow-relay.server.ts) and the local test both use it as is.
//
// Why it exists: Grow reports every payment to morning, and morning writes an invoice for each report.
// A site order is paid through Grow too, but its invoice (with the products) already comes from morning's
// Shopify plugin, so the report would make a second one. Reports of site orders are therefore held back,
// and every other report (a payment link sent from Grow, a card charged in the Grow app) goes on to morning.

/**
 * "מערכת חיצונית" is Grow's name for a payment that arrived through its API. That covers the Shopify checkout,
 * a payment of a morning document, and also a card that is charged by hand. Only the first two are invoiced
 * elsewhere, so the source alone is not enough: the description has to say it is one of them.
 */
export const EXTERNAL_SOURCE = "מערכת חיצונית";
/** Shopify's payment id, as Grow writes it on every site order: "מזהה הזמנה: r" and the id. */
const SITE_ORDER = /^מזהה הזמנה:\s*r[A-Za-z0-9]{10,}$/;
/** A payment of a document that morning already issued: "חשבונית מס 50192". */
const MORNING_DOCUMENT = /^חשבונית(?: מס| עסקה)? \d+$/;

export interface GrowReport {
  /** forward: morning should get the report. hold: a site order or a morning document, invoiced elsewhere. */
  action: "forward" | "hold";
  /** Why, in a word. manual_charge is a card charged by hand; a report without a source is always passed on. */
  reason: "site_source" | "morning_document" | "manual_charge" | "other_source" | "no_source";
  format: "json" | "form" | "unknown";
  paymentSource: string | null;
  transactionCode: string | null;
  asmachta: string | null;
  sum: string | null;
  description: string | null;
}

const clean = (value: unknown): string | null => {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const s = String(value).replace(/\s+/g, " ").trim();
  return s ? s.slice(0, 300) : null;
};

/** The report as flat key and value pairs, whichever way Grow sent it (JSON, or a form with data[...] keys). */
function flatten(rawBody: string): { format: GrowReport["format"]; fields: Map<string, unknown> } {
  const fields = new Map<string, unknown>();
  const add = (key: string, value: unknown) => {
    if (!fields.has(key)) fields.set(key, value);
  };
  const walk = (node: unknown, depth: number) => {
    if (!node || typeof node !== "object" || Array.isArray(node) || depth > 2) return;
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (value && typeof value === "object") walk(value, depth + 1);
      else add(key, value);
    }
  };
  const text = rawBody.trim();
  if (text.startsWith("{")) {
    try {
      walk(JSON.parse(text), 0);
      return { format: "json", fields };
    } catch {
      // Not JSON after all: fall through and read it as a form.
    }
  }
  if (text.includes("=")) {
    for (const [key, value] of new URLSearchParams(text)) {
      // data[paymentSource] and paymentSource are the same field.
      const inner = /\[([^\]]+)\]$/.exec(key);
      add(inner ? inner[1] : key, value);
    }
    if (fields.size) return { format: "form", fields };
  }
  return { format: "unknown", fields };
}

/** What to do with one report. Anything that cannot be read, or carries no source, goes on to morning. */
export function readGrowReport(rawBody: string): GrowReport {
  const { format, fields } = flatten(rawBody);
  const pick = (...names: string[]) => {
    for (const name of names) {
      const value = clean(fields.get(name));
      if (value) return value;
    }
    return null;
  };
  const paymentSource = pick("paymentSource", "payment_source");
  const description = pick("paymentDesc", "description");
  const external = paymentSource === EXTERNAL_SOURCE;
  const siteOrder = external && SITE_ORDER.test(description ?? "");
  const morningDocument = external && MORNING_DOCUMENT.test(description ?? "");
  return {
    action: siteOrder || morningDocument ? "hold" : "forward",
    reason: siteOrder ? "site_source" : morningDocument ? "morning_document" : external ? "manual_charge" : paymentSource ? "other_source" : "no_source",
    format,
    paymentSource,
    transactionCode: pick("transactionCode", "transactionId", "regular_payment_id"),
    asmachta: pick("asmachta"),
    sum: pick("paymentSum", "sum"),
    description,
  };
}
