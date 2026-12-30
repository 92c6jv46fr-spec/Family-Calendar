// The calendar's only server function: joining with a code, and sending notifications.
// Deploy with verify_jwt = false: people who join have no login yet, and the database signs in with its own secret.
import { seal, newKeys, type Keys } from "./webpush.ts";
const env = (k: string) => Deno.env.get(k) ?? "";
const URL_ = env("SUPABASE_URL");
const KEY = (() => { try { const k = JSON.parse(env("SUPABASE_SECRET_KEYS")); return k.default ?? Object.values(k)[0]; } catch { return ""; } })() || env("SUPABASE_SERVICE_ROLE_KEY");
const head: Record<string, string> = { apikey: KEY, "Content-Type": "application/json", ...(KEY.startsWith("ey") ? { Authorization: "Bearer " + KEY } : {}) };
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization,apikey,content-type,x-client-info", "Content-Type": "application/json" };
const say = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: cors });
async function call(path: string, body?: unknown, method = "POST") {
  const r = await fetch(URL_ + path, { method, headers: head, body: body === undefined ? undefined : JSON.stringify(body) });
  const x = await r.text();
  return { ok: r.ok, status: r.status, body: x ? JSON.parse(x) : null };
}
const rpc = async (f: string, a: unknown = {}) => { const r = await call("/rest/v1/rpc/" + f, a); if (!r.ok) throw new Error(f + " " + r.status); return r.body; };

async function keys(): Promise<Keys> {
  const got = await rpc("srv_vapid");
  return JSON.parse(got ?? await rpc("srv_vapid", { v: JSON.stringify(await newKeys()) }));
}

async function join(b: { code?: string; email?: string; password?: string }) {
  const code = String(b.code ?? "").toUpperCase().replace(/[^0-9A-F]/g, ""), email = String(b.email ?? "").trim().toLowerCase(), password = String(b.password ?? "");
  if (password.length < 8) return say({ error: "short" }, 400);
  const c = await rpc("srv_code", { c: code });
  if (!c) return say({ error: "code" }, 400);
  if (c.kind == "reset") {
    const u = await call("/auth/v1/admin/users/" + c.user_id, undefined, "GET");
    if (!u.ok || u.body.email != email) return say({ error: "email" }, 400);
    if (!await rpc("srv_take", { c: code, u: c.user_id })) return say({ error: "code" }, 400);
    const r = await call("/auth/v1/admin/users/" + c.user_id, { password }, "PUT");
    return r.ok ? say({ ok: 1 }) : say({ error: "weak" }, 400);
  }
  const u = await call("/auth/v1/admin/users", { email, password, email_confirm: true });
  if (!u.ok) return say({ error: /exist|registered/i.test(JSON.stringify(u.body)) ? "exists" : /password/i.test(JSON.stringify(u.body)) ? "weak" : "email" }, 400);
  let done = false;
  try { done = await rpc("srv_take", { c: code, u: u.body.id }); } finally { if (!done) await call("/auth/v1/admin/users/" + u.body.id, {}, "DELETE"); }
  return done ? say({ ok: 1 }) : say({ error: "code" }, 400);
}

type Push = { kind: string; ref: string; endpoint: string; p256dh: string; auth: string; lang: string; n?: number; data: { from?: string; title?: string; start?: string; date?: string; rem?: number; snd?: string; list?: { title: string; start: string }[] } };
function words(p: Push) {
  const de = p.lang == "de", d = p.data, who = d.from || (de ? "Familie" : "Family");
  if (p.kind == "msg") return { title: who, body: de ? "hat dir eine Nachricht geschrieben" : "sent you a message" };
  if (p.kind == "note") return { title: d.title || (de ? "Notiz" : "Note"), body: de ? `${who} hat dich in einer Notiz erwähnt` : `${who} mentioned you in a note` };
  if (p.kind == "fb") return { title: de ? `Rückmeldung von ${who}` : `Feedback from ${who}`, body: d.title || "" };
  if (p.kind == "new") {
    const day = d.date ? new Date(d.date + "T12:00:00Z").toLocaleDateString(de ? "de-AT" : "en-GB", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }) : "";
    return { title: de ? `Neuer Eintrag von ${who}` : `New entry from ${who}`, body: [d.title, [day, d.start].filter(Boolean).join(", ")].filter(Boolean).join(" · ").slice(0, 300) };
  }
  if (p.kind == "day") {
    const l = d.list ?? [], c = l.length;
    return { title: c ? (de ? `Heute ${c} ${c == 1 ? "Eintrag" : "Einträge"}` : `${c} ${c == 1 ? "entry" : "entries"} today`) : de ? "Heute ist nichts geplant" : "Nothing planned today",
      body: l.slice(0, 5).map((x) => (x.start ? x.start + " " : "") + x.title).join(" · ").slice(0, 300) };
  }
  const n = d.rem ?? 0, span = n == 60 ? (de ? "einer Stunde" : "an hour") : n + (de ? " Minuten" : " minutes");
  return { title: d.title || "", body: n ? (de ? `In ${span}, um ${d.start} Uhr` : `In ${span}, at ${d.start}`) : (de ? `Jetzt, ${d.start} Uhr` : `Now, ${d.start}`) };
}
const d_silent = (p: Push) => p.data.snd == "off" || undefined;
async function push(secret: string) {
  const list: Push[] = await rpc("srv_push", { secret });
  if (!list.length) return say({ sent: 0 });
  const k = await keys();
  const all = await Promise.allSettled(list.map(async (p) => {
    const { headers, body } = await seal(p, JSON.stringify({ ...words(p), tag: p.ref, kind: p.kind, n: p.n, silent: d_silent(p) }), k, URL_);
    const r = await fetch(p.endpoint, { method: "POST", headers, body, signal: AbortSignal.timeout(15000) });
    if (r.status == 404 || r.status == 410) await rpc("srv_gone", { endpoint: p.endpoint });
    if (!r.ok) { console.error("push", new URL(p.endpoint).host, r.status, (await r.text()).slice(0, 200)); throw 0; }
  }));
  return say({ sent: all.filter((x) => x.status == "fulfilled").length, of: list.length });
}

const answer = async (q: Request) => {
  if (q.method == "OPTIONS") return new Response(null, { headers: cors });
  try {
    const b = await q.json();
    if (b.do == "join") return await join(b);
    if (b.do == "key") return say({ key: (await keys()).pub });
    if (b.do == "widget") { const x = /^[0-9a-f]{64}$/.test(b.key) ? await rpc("srv_widget", { k: b.key }) : null; return x ? say(x) : say({ error: "key" }, 403); }
    if (b.do == "push") return await push(q.headers.get("x-secret") ?? "");
    return say({ error: "?" }, 400);
  } catch (e) { console.error(e); return say({ error: "server" }, 500); }
};
if (env("PORT")) Deno.serve({ port: +env("PORT") }, answer); else Deno.serve(answer);
