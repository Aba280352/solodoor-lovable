// Reads a payment report that Grow sends after a payment and decides whether morning should hear about it.
// No imports on purpose: the server handler (grow-relay.server.ts) and the local test both use it as is.
//
// Why it exists: Grow reports every payment to morning, and morning writes an invoice for each report.
// A site order is paid through Grow too, but its invoice (with the products) already comes from morning's
// Shopify plugin, so the report would make a second one. Reports of site orders are therefore held back,
// and every other report (a payment link sent from Grow, a card charged in the Grow app) goes on to morning.

/**
 * The payment sources whose invoice comes from somewhere else. Grow names a payment that arrived through
 * its API "מערכת חיצונית": the Shopify checkout, and also a payment link made inside morning (morning
 * writes that invoice itself). A link made in Grow is "לינק חד פעמי", a charge in the app "אפליקציה".
 */
export const HELD_BACK_SOURCES = ["מערכת חיצונית"];

export interface GrowReport {
  /** forward: morning should get the report. hold: a site order, morning's Shopify plugin invoices it. */
  action: "forward" | "hold";
  /** Why, in a word: site_source, other_source, no_source (a report without a source is always passed on). */
  reason: "site_source" | "other_source" | "no_source";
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
  const held = paymentSource !== null && HELD_BACK_SOURCES.includes(paymentSource);
  return {
    action: held ? "hold" : "forward",
    reason: held ? "site_source" : paymentSource ? "other_source" : "no_source",
    format,
    paymentSource,
    transactionCode: pick("transactionCode", "transactionId", "regular_payment_id"),
    asmachta: pick("asmachta"),
    sum: pick("paymentSum", "sum"),
    description: pick("paymentDesc", "description"),
  };
}
