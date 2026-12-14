// Stands between Grow and morning: Grow reports each payment here instead of straight to morning, and the
// report goes on to morning unless it is a site order (see grow-relay.ts for the rule and the reason).
// Served by the server route /api/public/grow-relay (src/routes/api/public/grow-relay.ts).
//
// The address is only useful with its key (?k=...): the table grow_relay_config keeps the key's SHA-256,
// never the key. The same row holds the mode:
//   observe  every report is written to grow_relay_events and nothing is sent to morning. Used while Grow
//            still reports to morning directly, to see real reports before anything depends on this code.
//   live     reports are passed on to morning as they came (same body, same content type), and morning's
//            answer is given back to Grow. Site orders are answered here and not passed on.
// The body is passed on byte for byte: it is never decoded and encoded again on the way, so Hebrew in an
// older encoding reaches morning as Grow wrote it. Decoding is only for reading the payment source.
// A report is written to the table before it is passed on, with the raw body, so one that morning refused
// can be sent again by hand. When passing on fails, the address in alert_email gets an email (through
// Resend, when RESEND_API_KEY is set). Saving to the table never blocks a report: if the table is down the
// report still goes to morning.
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { readGrowReport, type GrowReport } from "./grow-relay";

/** Where Grow reported until now: morning's own address for Grow payments. */
const MORNING_IPN = "https://www.greeninvoice.co.il/api/v1/plugins/morning/ipn";
const FROM_EMAIL = "סולודור <onboarding@resend.dev>";
const MAX_BODY = 200_000;
const FORWARD_TIMEOUT_MS = 20_000;

// The two tables are newer than the generated database types, so they are reached through the untyped client.
const db = supabaseAdmin as unknown as SupabaseClient;

const env = (name: string): string | undefined => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name];

const plain = (status: number, body: string) => new Response(body, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The body as text for reading. `exact` is false when it was not clean UTF-8 (then Hebrew's older encoding is tried). */
function decode(bytes: Uint8Array): { text: string; exact: boolean } {
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  if (!utf8.includes("\uFFFD")) return { text: utf8, exact: true };
  try {
    return { text: new TextDecoder("windows-1255").decode(bytes), exact: false };
  } catch {
    return { text: utf8, exact: false };
  }
}

function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

interface Config {
  mode: "observe" | "live";
  key_hash: string | null;
  target_url: string | null;
  alert_email: string | null;
}

type Outcome = "observed" | "held_site_order" | "forwarded" | "forward_failed";

/** Adds what happened to the report's row. A failure here is logged and nothing more: the report matters, not the note. */
async function note(id: string | null, values: Record<string, unknown>): Promise<void> {
  if (!id) return;
  const { error } = await db.from("grow_relay_events").update(values).eq("id", id);
  if (error) console.error("grow relay: event update failed", error);
}

async function alert(config: Config, report: GrowReport, detail: string): Promise<boolean> {
  const key = env("RESEND_API_KEY");
  if (!key || !config.alert_email) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env("LEADS_FROM_EMAIL") || FROM_EMAIL,
        to: [config.alert_email],
        subject: "סולודור: דיווח על תשלום לא הגיע למורנינג",
        html:
          `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">` +
          `<p>תשלום שהתקבל ב-Grow לא עבר למורנינג, ולכן כנראה לא יצאה עליו חשבונית.</p>` +
          `<p>סכום: ${report.sum ?? "לא ידוע"}<br>אסמכתא: ${report.asmachta ?? "לא ידועה"}<br>מקור: ${report.paymentSource ?? "לא ידוע"}<br>מה קרה: ${detail.replace(/[<>&]/g, " ")}</p>` +
          `<p>הדיווח המלא שמור בטבלה grow_relay_events, ואפשר להוציא את החשבונית ידנית במורנינג.</p></div>`,
      }),
    });
    return res.ok;
  } catch (e) {
    console.error("grow relay: alert failed", e);
    return false;
  }
}

/** One try at morning. `sent` is false only when the request certainly never left (so trying again cannot double an invoice). */
async function post(url: string, body: ArrayBuffer, headers: Record<string, string>): Promise<{ status: number; text: string; type: string | null } | { error: string; sent: boolean }> {
  try {
    const res = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(FORWARD_TIMEOUT_MS) });
    return { status: res.status, text: (await res.text()).slice(0, 20_000), type: res.headers.get("content-type") };
  } catch (e) {
    const name = (e as { name?: string })?.name ?? "";
    return { error: `${name} ${(e as Error)?.message ?? e}`.trim().slice(0, 500), sent: name === "TimeoutError" || name === "AbortError" };
  }
}

export async function handleGrowReport(request: Request): Promise<Response> {
  const key = new URL(request.url).searchParams.get("k") ?? "";
  if (key.length < 24 || key.length > 200) return plain(404, "Not found");

  const { data, error: configError } = await db.from("grow_relay_config").select("mode, key_hash, target_url, alert_email").eq("id", "main").maybeSingle();
  const config = data as Config | null;
  // Without its settings the relay cannot tell a real report from a stray request. 503 tells Grow the report was not taken.
  if (configError || !config?.key_hash) {
    console.error("grow relay: no config", configError);
    return plain(503, "Not ready");
  }
  if (config.key_hash !== (await sha256(key))) return plain(404, "Not found");

  const buffer = await request.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength > MAX_BODY) return plain(413, "Too large");
  const { text: rawBody, exact } = decode(bytes);
  const contentType = request.headers.get("content-type");
  const report = readGrowReport(rawBody);
  const live = config.mode === "live";

  const first: Outcome = !live ? "observed" : report.action === "hold" ? "held_site_order" : "forward_failed";
  const { data: saved, error: saveError } = await db
    .from("grow_relay_events")
    .insert({
      mode: live ? "live" : "observe",
      outcome: first,
      // In observe mode this is what live mode would have done with the report.
      action: report.action,
      reason: report.reason,
      body_format: report.format,
      payment_source: report.paymentSource,
      transaction_code: report.transactionCode,
      asmachta: report.asmachta,
      amount: report.sum,
      description: report.description,
      content_type: contentType,
      user_agent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
      // Text that is not clean UTF-8 is kept as base64 too, so the exact bytes can be sent again.
      raw_body: (exact ? rawBody : `base64:${base64(bytes)}\n${rawBody}`).replace(/\u0000/g, ""),
      // Until morning answers, a report that should go on counts as not delivered.
      forward_error: live && report.action === "forward" ? "pending" : null,
    })
    .select("id")
    .single();
  if (saveError) console.error("grow relay: event insert failed", saveError);
  const id = (saved as { id: string } | null)?.id ?? null;

  if (!live || report.action === "hold") return plain(200, "OK");

  const headers: Record<string, string> = { "Content-Type": contentType ?? "application/json" };
  const agent = request.headers.get("user-agent");
  if (agent) headers["User-Agent"] = agent;
  const target = config.target_url || MORNING_IPN;
  const started = Date.now();
  let attempts = 1;
  let result = await post(target, buffer, headers);
  if ("error" in result && !result.sent) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    attempts = 2;
    result = await post(target, buffer, headers);
  }
  const ms = Date.now() - started;

  if ("error" in result) {
    const alerted = await alert(config, report, result.error);
    await note(id, { forward_error: result.error, forward_ms: ms, attempts, alerted });
    return plain(502, "Upstream unreachable");
  }
  const ok = result.status >= 200 && result.status < 300;
  const alerted = ok ? false : await alert(config, report, `מורנינג ענה ${result.status}: ${result.text.slice(0, 300)}`);
  await note(id, { outcome: ok ? "forwarded" : "forward_failed", forward_status: result.status, forward_body: result.text, forward_error: null, forward_ms: ms, attempts, alerted });
  // Grow gets exactly what morning said, as if it had asked morning itself.
  return new Response(result.text, { status: result.status, headers: { "Content-Type": result.type ?? "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
