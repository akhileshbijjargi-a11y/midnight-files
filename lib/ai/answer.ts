// The suspect agent: retrieve -> generate -> check -> (maybe) fall back.
// `generate` is injected so the same flow runs with a real model on the
// server, or with a stub in tests and in the offline fallback.

import type { LevelNumber } from "../game/rules";
import type { Case, QuestionTopic } from "../types";
import { checkReply, revealsClue } from "./guard";
import { buildPrompt, buildSystem, type Turn } from "./prompt";
import { retrieveFacts } from "./retrieve";

export interface AskInput {
  question: string;
  topic?: QuestionTopic;
  suspectId: string;
  level: LevelNumber;
  struggling: boolean;
  history: Turn[];
}

export interface AskResult {
  reply: string;
  clueId: string | null;
  source: "ai" | "fallback";
  retrieved: string[]; // fact ids, for transparency in the UI and logs
  note?: string; // why we fell back
}

export type Generate = (system: string, prompt: string) => Promise<string>;

/** Offline answer: the top retrieved fact, or the suspect's generic line. */
export function fallbackAnswer(c: Case, input: AskInput): AskResult {
  const suspect = c.suspects.find((s) => s.id === input.suspectId)!;
  const hits = retrieveFacts(suspect, input.question, input.topic);
  const top = hits[0]?.fact;
  return {
    reply: top ? top.text : suspect.answers.other,
    clueId: top?.clueId ?? null,
    source: "fallback",
    retrieved: hits.map((h) => h.fact.id),
  };
}

export async function answerQuestion(c: Case, input: AskInput, generate: Generate): Promise<AskResult> {
  const suspect = c.suspects.find((s) => s.id === input.suspectId);
  if (!suspect) throw new Error("unknown suspect");

  // 1. Retrieve the relevant facts from this suspect's knowledge base.
  const hits = retrieveFacts(suspect, input.question, input.topic);
  const fallback = fallbackAnswer(c, input);

  // 2. Generate an in-character reply from those facts.
  let reply: string;
  try {
    reply = (await generate(
      buildSystem(suspect, input.level, input.struggling),
      buildPrompt(input.question, hits, input.history),
    )).trim();
  } catch (e) {
    return { ...fallback, note: e instanceof Error ? e.message : "model error" };
  }

  // 3. Check the reply. A failed check means the written answer is used.
  const verdict = checkReply(reply, suspect, c);
  if (!verdict.ok) return { ...fallback, note: `guard: ${verdict.reason}` };

  // 4. The code (not the model) decides whether a clue was revealed.
  const top = hits[0]?.fact;
  const clueId = revealsClue(reply, top) ? top!.clueId! : null;
  if (top?.clueId && !clueId) {
    // The reply skipped the key evidence; use the written answer so the clue is fair.
    return { ...fallback, note: "guard: clue detail missing" };
  }
  return { reply, clueId, source: "ai", retrieved: hits.map((h) => h.fact.id) };
}
