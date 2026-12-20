// Plain-code game rules: level settings, scoring and question matching.
// Nothing in this file is decided by AI.

import { SAMPLE_CASE } from "../cases/sample";
import type { Case, QuestionTopic } from "../types";

export type LevelNumber = 1 | 2 | 3;

/** Per-level settings. */
export const LEVELS: Record<
  LevelNumber,
  { name: string; suspects: number; questions: number }
> = {
  1: { name: "Rookie", suspects: 3, questions: 12 },
  2: { name: "Inspector", suspects: 4, questions: 10 },
  3: { name: "Chief", suspects: 5, questions: 8 },
};

export const MAX_LEVEL: LevelNumber = 3;
export const STARTING_LIVES = 3;
export const HINTS_PER_CASE = 2;

/** Score values. */
export const SCORE = {
  solve: 100,
  perUnusedQuestion: 10,
  perClue: 20,
  wrongAccusation: -30,
  hint: -15,
} as const;

/**
 * Builds the case for a level from the one sample case: keep the culprit,
 * fill the remaining seats with the first innocent suspects, and drop clues
 * that belonged to suspects who are no longer in the case.
 */
export function buildCaseForLevel(level: LevelNumber): Case {
  const cfg = LEVELS[level];
  const culprit = SAMPLE_CASE.suspects.find((s) => s.id === SAMPLE_CASE.culpritId)!;
  const innocents = SAMPLE_CASE.suspects.filter((s) => s.id !== culprit.id);
  const chosen = new Set([culprit.id, ...innocents.slice(0, cfg.suspects - 1).map((s) => s.id)]);
  // Keep the original ordering so the culprit isn't always first.
  const suspects = SAMPLE_CASE.suspects.filter((s) => chosen.has(s.id));
  // Keep only clues that some remaining suspect can actually reveal.
  const reachable = new Set(suspects.flatMap((s) => s.facts.map((f) => f.clueId)));
  const clues = SAMPLE_CASE.clues.filter((c) => reachable.has(c.id));
  return { ...SAMPLE_CASE, level, suspects, clues, questionLimit: cfg.questions };
}

/** Points earned for solving a case. */
export interface ScoreBreakdown {
  solve: number;
  unusedQuestions: number;
  clues: number;
  total: number;
}

export function scoreSolvedCase(questionsLeft: number, cluesFound: number): ScoreBreakdown {
  const unusedQuestions = questionsLeft * SCORE.perUnusedQuestion;
  const clues = cluesFound * SCORE.perClue;
  return { solve: SCORE.solve, unusedQuestions, clues, total: SCORE.solve + unusedQuestions + clues };
}

/** Quick-question chips shown in the chat. */
export const QUICK_QUESTIONS: { text: string; topic: QuestionTopic }[] = [
  { text: "Where were you at 10 PM?", topic: "whereabouts" },
  { text: "Who did you see?", topic: "witnessed" },
  { text: "Did you know the victim?", topic: "relationship" },
  { text: "What were you doing at the time?", topic: "activity" },
];

/** Maps a typed question to a topic using simple keyword matching. */
export function detectTopic(text: string): QuestionTopic {
  const t = text.toLowerCase();
  const has = (words: string[]) => words.some((w) => t.includes(w));
  if (has(["know", "victim", "edmund", "relationship", "enemy", "enemies", "money", "argu"])) return "relationship";
  if (has(["see", "saw", "notice", "anyone", "anybody", "hear", "heard"])) return "witnessed";
  if (has(["where", "alibi", "10", "location"])) return "whereabouts";
  if (has(["doing", "what were you", "time", "busy"])) return "activity";
  return "other";
}
