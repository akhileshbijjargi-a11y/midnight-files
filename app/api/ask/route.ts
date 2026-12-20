// POST /api/ask: the suspect agent endpoint. The model runs on the server so
// no API key is ever sent to the phone. Auth is Vercel's AI Gateway: on a
// Vercel deployment it uses the project's OIDC token, so there is no key.

import { generateText } from "ai";
import { answerQuestion, fallbackAnswer, type AskInput } from "@/lib/ai/answer";
import { buildCaseForLevel, type LevelNumber } from "@/lib/game/rules";

export const maxDuration = 30;

const MODEL = process.env.AI_MODEL ?? "anthropic/claude-haiku-5-5";
const TOPICS = ["whereabouts", "witnessed", "relationship", "activity", "other"];

export async function POST(request: Request) {
  // Validate everything: the body comes from an untrusted phone.
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const level = Number(body.level) as LevelNumber;
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 200) : "";
  const suspectId = typeof body.suspectId === "string" ? body.suspectId : "";
  const topic = typeof body.topic === "string" && TOPICS.includes(body.topic) ? (body.topic as AskInput["topic"]) : undefined;
  const history = Array.isArray(body.history)
    ? body.history.slice(-8).flatMap((t): AskInput["history"] =>
        t && (t.from === "player" || t.from === "suspect") && typeof t.text === "string"
          ? [{ from: t.from, text: t.text.slice(0, 300) }]
          : [],
      )
    : [];
  if (![1, 2, 3].includes(level) || !question) return Response.json({ error: "bad input" }, { status: 400 });

  // The case is rebuilt on the server; the client only names a suspect.
  const c = buildCaseForLevel(level);
  if (!c.suspects.some((s) => s.id === suspectId)) return Response.json({ error: "bad suspect" }, { status: 400 });
  const input: AskInput = { question, topic, suspectId, level, struggling: body.struggling === true, history };

  try {
    const result = await answerQuestion(c, input, async (system, prompt) => {
      const { text } = await generateText({
        model: MODEL,
        system,
        prompt,
        maxOutputTokens: 160,
        temperature: 0.7,
        abortSignal: AbortSignal.timeout(9000),
      });
      return text;
    });
    return Response.json(result);
  } catch {
    return Response.json(fallbackAnswer(c, input));
  }
}
