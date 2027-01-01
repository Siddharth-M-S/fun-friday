// Shared Gemini backend for Fun Friday Pages Functions.
// GEMINI_API_KEY is read ONLY from env (Cloudflare secret). Never log it,
// never return it, never put it in the frontend bundle.

const buckets = new Map(); // ip -> {count, resetAt} (per-isolate, best effort)
let daily = { day: "", count: 0 };

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export function rateLimit(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const now = Date.now();
  const perHour = Number(env.AI_RATE_PER_HOUR || 30);
  const perDay = Number(env.AI_DAILY_CAP || 300);
  const today = new Date().toISOString().slice(0, 10);
  if (daily.day !== today) daily = { day: today, count: 0 };
  if (daily.count >= perDay) return "daily AI cap reached";
  let b = buckets.get(ip);
  if (!b || b.resetAt < now) { b = { count: 0, resetAt: now + 3600_000 }; buckets.set(ip, b); }
  if (b.count >= perHour) return "rate limit: too many AI requests this hour";
  b.count++; daily.count++;
  return null;
}

export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true; // curl/health checks; rate limit still applies
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

const FLAG = [
  /\b(politic|election|vote|bjp|congress|dmk|aiadmk)\b/i,
  /\b(religion|god|temple|church|mosque|prayer)\b/i,
  /\b(alcohol|beer|wine|drunk|smoke|drug)\b/i,
  /\b(sexy|kiss|dating|romance|crush)\b/i,
  /\b(salary|appraisal|promotion|fired|layoff|manager is|boss is)\b/i,
  /\b(kill|die|dead|suicide|hurt yourself)\b/i,
  /\b(worst|best employee|rank|ranking|score|winner|loser|eliminat)/i,
  /\b(roast|mock|tease|embarrass|shame)\b/i,
];
export function safety(text) {
  for (const p of FLAG) if (p.test(text)) return { status: "flag", reason: "Safety Agent flagged this prompt" };
  if (String(text).trim().length < 3) return { status: "flag", reason: "Too short" };
  return { status: "pass", reason: "No insult, targeting, politics, religion, ranking or evaluation language found" };
}

export async function geminiJSON(env, system, user, maxTokens = 1200) {
  const key = env.GEMINI_API_KEY;
  if (!key) { const e = new Error("ai_not_configured"); e.code = "ai_not_configured"; throw e; }
  const model = env.GEMINI_MODEL || "gemini-2.5-flash-lite";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        signal: ctrl.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: {
            temperature: 0.8, maxOutputTokens: maxTokens,
            responseMimeType: "application/json",
          },
        }),
      },
    );
    if (!res.ok) { const e = new Error(`gemini_http_${res.status}`); e.code = "gemini_error"; throw e; }
    const body = await res.json();
    const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    return JSON.parse(text);
  } finally { clearTimeout(timer); }
}

const clip = (v, n) => String(v ?? "").slice(0, n);

export async function contentPrompts(env, args = {}) {
  const count = Math.min(12, Math.max(1, Number(args.count) || 8));
  const avoid = Array.isArray(args.avoid) ? args.avoid.slice(-40).map((a) => clip(a, 120)) : [];
  const out = await geminiJSON(env,
    "You generate prompts for a no-score office Fun Friday game for Indian IT colleagues. " +
    "Rules: kind, inclusive, shy-friendly, no politics/religion/alcohol/romance/ranking/scores/work evaluation, " +
    "no targeting a person, short (under 18 words each), fresh and funny. " +
    'Reply ONLY JSON: {"prompts":["..."]}',
    `Game: ${clip(args.gameName, 80)}\nHow it plays: ${clip(args.gameHow, 600)}\n` +
    `Language: ${clip(args.language || "English", 40)} (Tanglish = Tamil written in English letters if asked)\n` +
    `Generate ${count} NEW prompts. Avoid repeats of: ${JSON.stringify(avoid)}`);
  const seen = new Set(avoid.map((a) => a.toLowerCase()));
  const prompts = (Array.isArray(out.prompts) ? out.prompts : [])
    .map((t) => clip(t, 240).trim()).filter(Boolean)
    .filter((t) => !seen.has(t.toLowerCase()))
    .slice(0, count)
    .map((text) => { const s = safety(text); return { text, safetyStatus: s.status, safetyReason: s.reason }; });
  return { prompts, source: "ai-model", note: "Gemini via Cloudflare Worker; Safety Agent checked every prompt." };
}

export async function voiceUnderstand(env, args = {}) {
  const out = await geminiJSON(env,
    "Extract Fun Friday planning details from a spoken transcript (English/Tanglish/Hinglish). " +
    'Reply ONLY JSON with any of: {"teamSize":number,"minutes":number,"room":"small"|"large"|"online",' +
    '"energy":"shy"|"mixed"|"high","language":string,"noCamera":boolean,"reel":boolean,"noProps":boolean,"seatedOnly":boolean}. ' +
    "Omit fields not mentioned. Never invent names.",
    `Transcript: ${clip(args.transcript, 800)}`, 300);
  const clean = { source: "ai-model" };
  if (Number.isFinite(out.teamSize)) clean.teamSize = Math.min(200, Math.max(2, Math.round(out.teamSize)));
  if (Number.isFinite(out.minutes)) clean.minutes = Math.min(240, Math.max(5, Math.round(out.minutes)));
  if (["small", "large", "online"].includes(out.room)) clean.room = out.room;
  if (["shy", "mixed", "high"].includes(out.energy)) clean.energy = out.energy;
  if (typeof out.language === "string") clean.language = clip(out.language, 40);
  for (const k of ["noCamera", "reel", "noProps", "seatedOnly"])
    if (typeof out[k] === "boolean") clean[k] = out[k];
  return clean;
}

export async function plannerPlan(env, args = {}) {
  const games = Array.isArray(args.games) ? args.games.slice(0, 40) : [];
  if (!games.length) throw new Error("no games supplied");
  const catalog = games.map((g) => ({
    id: clip(g.id, 60), name: clip(g.name, 80), minutes: Number(g.minutes) || 10,
    energy: Number(g.energy) || 3, shyFriendly: !!g.shyFriendly, seated: !!g.seated,
    props: clip(g.props, 60), hero: !!g.hero, reelFriendly: !!g.reelFriendly,
    spotlight: clip(g.spotlight, 20), camera: !!g.camera, touch: !!g.touch, prep: !!g.prep,
  }));
  const constraints = {
    teamSize: Number(args.teamSize) || 18, minutes: Number(args.minutes) || 45,
    room: clip(args.room, 20), energy: clip(args.energy, 20), language: clip(args.language, 40),
    excludeIds: (args.excludeIds || []).slice(0, 40), preferIds: (args.preferIds || []).slice(0, 20),
    noCamera: !!args.noCamera, noProps: !!args.noProps, seatedOnly: !!args.seatedOnly, reel: !!args.reel,
  };
  const out = await geminiJSON(env,
    "You are the Fun Friday Planner Agent. Pick 4-6 games ONLY from the catalog ids given. " +
    "Hard rules: respect excludeIds; noCamera excludes camera games; seatedOnly only seated; " +
    "shy energy excludes solo spotlight/camera/touch; gentle opener, peak middle, calm closer; " +
    "total fits minutes. No scores/ranking. " +
    'Reply ONLY JSON: {"picks":[{"gameId":"...","role":"...","reason":"...","minutes":number}],"summary":"..."}',
    `Constraints: ${JSON.stringify(constraints)}\nCatalog: ${JSON.stringify(catalog)}`, 900);
  const byId = new Map(catalog.map((g) => [g.id, g]));
  const picks = (Array.isArray(out.picks) ? out.picks : [])
    .filter((p) => byId.has(p.gameId) && !constraints.excludeIds.includes(p.gameId))
    .filter((p) => { const g = byId.get(p.gameId);
      return !(constraints.noCamera && g.camera) && !(constraints.seatedOnly && !g.seated) &&
        !(constraints.energy === "shy" && (g.spotlight === "solo" || g.camera || g.touch)) && !g.prep; })
    .slice(0, 6)
    .map((p) => ({ gameId: p.gameId, role: clip(p.role || "Group laughter", 60),
      reason: clip(p.reason || "fits the team", 200),
      minutes: Math.min(30, Math.max(4, Number(p.minutes) || byId.get(p.gameId).minutes)) }));
  if (picks.length < 3) throw new Error("planner returned too few valid picks");
  return {
    picks,
    totalMinutes: picks.reduce((a, p) => a + p.minutes, 0) + 5,
    propsList: [...new Set(picks.map((p) => byId.get(p.gameId).props).filter((x) => x && !/none/i.test(x)))],
    summary: clip(out.summary || "AI planner plan. No scores, no ranking — everyone rotates.", 400),
    source: "ai-model",
  };
}

export async function reelCaption(env, args = {}) {
  const names = (Array.isArray(args.gameNames) ? args.gameNames : []).slice(0, 8).map((n) => clip(n, 60));
  const out = await geminiJSON(env,
    "Write a short, warm Instagram caption for an office Fun Friday reel. No scores/ranking. " +
    'Reply ONLY JSON: {"caption":"...","hashtags":"#... #...","overlays":["...","...","...","..."]}',
    `Games played: ${names.join(", ") || "Fun Friday games"}. Team size: ${Number(args.teamSize) || 18}.`, 500);
  return {
    caption: clip(out.caption, 600), hashtags: clip(out.hashtags, 300),
    overlays: (Array.isArray(out.overlays) ? out.overlays : []).slice(0, 4).map((o) => clip(o, 80)),
    source: "ai-model",
  };
}

export function guard(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!sameOrigin(request)) return json({ error: "cross_origin_blocked" }, 403);
  const limited = rateLimit(request, env);
  if (limited) return json({ error: "rate_limited", detail: limited, fallback: "local" }, 429);
  return null;
}

export function aiError(e) {
  if (e?.code === "ai_not_configured")
    return json({ error: "ai_not_configured", fallback: "local",
      detail: "GEMINI_API_KEY secret not set yet — app uses labelled local fallback." }, 503);
  return json({ error: "ai_unavailable", fallback: "local",
    detail: String(e?.message || "unknown").slice(0, 80) }, 502);
}
