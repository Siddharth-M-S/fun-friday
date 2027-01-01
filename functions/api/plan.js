import { json, guard, aiError, plannerPlan, voiceUnderstand } from "../_lib/gemini.js";

// POST /api/plan {transcript}              -> voice understanding fields
// POST /api/plan {games:[...], ...rules}  -> {picks,totalMinutes,propsList,summary}
export async function onRequest(context) {
  const blocked = guard(context.request, context.env);
  if (blocked) return blocked;
  try {
    const args = await context.request.json().catch(() => ({}));
    if (typeof args.transcript === "string" && !args.games)
      return json(await voiceUnderstand(context.env, args));
    return json(await plannerPlan(context.env, args));
  } catch (e) { return aiError(e); }
}
