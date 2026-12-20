// POST /api/hint: Sergeant Pike, the hint agent (see lib/ai/hint.ts).

import { generateText } from "ai";
import { fallbackHint, getHint, type HintInput } from "@/lib/ai/hint";
import { buildCaseForLevel, type LevelNumber } from "@/lib/game/rules";

export const maxDuration = 30;
const MODEL = process.env.AI_MODEL ?? "anthropic/claude-haiku-5-5";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const level = Number(body.level) as LevelNumber;
  if (![1, 2, 3].includes(level)) return Response.json({ error: "bad level" }, { status: 400 });
  const c = buildCaseForLevel(level);
  // Only accept ids that really exist in this case.
  const ids = (v: unknown, allowed: string[]) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && allowed.includes(x)) : [];
  const input: HintInput = {
    level,
    foundClueIds: ids(body.foundClueIds, c.clues.map((x) => x.id)),
    questionedIds: ids(body.questionedIds, c.suspects.map((s) => s.id)),
    questionsLeft: Math.max(0, Math.min(99, Number(body.questionsLeft) || 0)),
  };
  try {
    return Response.json(
      await getHint(c, input, async (system, prompt) => {
        const { text } = await generateText({ model: MODEL, system, prompt, maxOutputTokens: 120, temperature: 0.8, abortSignal: AbortSignal.timeout(9000) });
        return text;
      }),
    );
  } catch {
    return Response.json({ text: fallbackHint(c, input), source: "fallback" });
  }
}
