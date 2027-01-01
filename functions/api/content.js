import { json, guard, aiError, contentPrompts } from "../_lib/gemini.js";

// POST /api/content {gameId, gameName, gameHow, count, language, avoid[]}
// -> {prompts:[{text,safetyStatus,safetyReason}], source:"ai-model", note}
export async function onRequest(context) {
  const blocked = guard(context.request, context.env);
  if (blocked) return blocked;
  try {
    const args = await context.request.json().catch(() => ({}));
    return json(await contentPrompts(context.env, args));
  } catch (e) { return aiError(e); }
}
