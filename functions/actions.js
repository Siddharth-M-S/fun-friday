import { json, guard, contentPrompts, plannerPlan, voiceUnderstand, reelCaption, safety } from "./_lib/gemini.js";

// Bridge for the existing frontend, which POSTs {action,args} to ./actions
// and expects {data}. AI actions run on Gemini (secret server-side).
// Non-AI actions return {error} with HTTP 200 so the frontend's tested
// localStorage fallback handles sessions/prompts on-device, while the
// circuit breaker stays closed (server is up) so AI buttons keep working.
// Missing GEMINI_API_KEY -> AI actions error -> labelled local fallback.

const LOCAL_ONLY = new Set([
  "saveSession", "deleteSession", "saveLocalPrompts", "approveGeneratedPrompt",
  "cleanupGeneratedPrompts", "markUsed", "logHost", "clearMyData",
]);

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body = {};
  try { body = await request.json(); } catch { /* empty */ }
  const action = String(body.action || "");
  const args = body.args || {};

  if (action === "getState")
    return json({ data: { sessions: [], generated: [], usedKeys: [], log: [] } });
  if (action === "safetyCheck")
    return json({ data: safety(String(args.text || "")) });
  if (LOCAL_ONLY.has(action))
    return json({ error: "local_only: handled on this device" });

  const ai = {
    generatePrompts: () => contentPrompts(env, args),
    plannerPlan: () => plannerPlan(env, args),
    voiceUnderstand: () => voiceUnderstand(env, args),
    reelCaption: () => reelCaption(env, args),
  }[action];
  if (!ai) return json({ error: `unknown action ${action}` });

  const blocked = guard(request, env);
  if (blocked) {
    // Keep HTTP 200 + {error} so frontend falls back locally, no hang.
    const b = await blocked.json().catch(() => ({}));
    return json({ error: b.error || "rate_limited" });
  }
  try {
    return json({ data: await ai() });
  } catch (e) {
    return json({ error: e?.code === "ai_not_configured" ? "ai_not_configured" : "ai_unavailable" });
  }
}
