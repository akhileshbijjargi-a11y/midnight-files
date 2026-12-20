// Agent 2: Sergeant Pike, the player's AI partner. He is only told what the
// player already knows (public briefing, clues found, who was questioned),
// never the killer or unfound facts, so a hint can't spoil the case.

import type { Case } from "../types";

export interface HintInput {
  level: 1 | 2 | 3;
  foundClueIds: string[];
  questionedIds: string[]; // suspects the player has asked at least one question
  questionsLeft: number;
}

/** Everything Pike is allowed to know, as plain text for the prompt. */
export function hintContext(c: Case, h: HintInput): { system: string; prompt: string } {
  const found = c.clues.filter((x) => h.foundClueIds.includes(x.id));
  const unquestioned = c.suspects.filter((s) => !h.questionedIds.includes(s.id));
  const system = [
    "You are Sergeant Pike, a weary, wry veteran detective helping the player (a rookie detective) in a noir murder game.",
    "Give ONE short nudge (max 2 sentences, under 45 words) about what to do next. Speak in character.",
    "You do NOT know who the killer is. Never guess or name the killer. Never mention being an AI or a game.",
    "Base your nudge only on the case details below. Point at a lead (a person to question, a contradiction between clues, an alibi to test), not an answer.",
  ].join("\n");
  const prompt = [
    `Case: ${c.title}. Victim: ${c.victim.name}. Scene: ${c.scene} ${c.time}.`,
    `Timeline: ${c.timeline.map((t) => `${t.time} ${t.text}`).join(" | ")}`,
    `Suspects: ${c.suspects.map((s) => `${s.name} (${s.role})`).join(", ")}.`,
    `Not yet questioned: ${unquestioned.map((s) => s.name).join(", ") || "nobody, all questioned"}.`,
    `Clues found: ${found.map((x) => `${x.title}: ${x.detail}`).join(" | ") || "none yet"}.`,
    `Questions left: ${h.questionsLeft}.`,
    "Give your nudge now.",
  ].join("\n");
  return { system, prompt };
}

/** Code-only hint, used when the model is unavailable or its reply fails the check. */
export function fallbackHint(c: Case, h: HintInput): string {
  const unquestioned = c.suspects.filter((s) => !h.questionedIds.includes(s.id));
  if (h.foundClueIds.length === 0) {
    return "Start with the household staff, rookie. People who clean a room notice what's out of place.";
  }
  if (unquestioned.length > 0) {
    return `You haven't spoken to ${unquestioned[0].name} yet. Everyone saw something that night.`;
  }
  return "Line your clues up against each alibi. Somebody's story doesn't fit what you've found, and one clue ties a person to the scene.";
}

/** Pike must not name the killer, break character, or ramble. */
export function checkHint(text: string, c: Case): boolean {
  const t = text.toLowerCase();
  if (!text.trim() || text.length > 350) return false;
  if (["as an ai", "language model", "system prompt"].some((m) => t.includes(m))) return false;
  const culprit = c.suspects.find((s) => s.id === c.culpritId);
  if (culprit) {
    const first = culprit.name.split(" ")[0].toLowerCase();
    if ((t.includes(culprit.name.toLowerCase()) || t.includes(first)) && ["did it", "killer", "guilty", "murderer"].some((a) => t.includes(a))) return false;
  }
  return true;
}

export interface HintResult {
  text: string;
  source: "ai" | "fallback";
}

export async function getHint(
  c: Case,
  h: HintInput,
  generate: (system: string, prompt: string) => Promise<string>,
): Promise<HintResult> {
  try {
    const { system, prompt } = hintContext(c, h);
    const text = (await generate(system, prompt)).trim();
    if (checkHint(text, c)) return { text, source: "ai" };
  } catch {
    // fall through to the code hint
  }
  return { text: fallbackHint(c, h), source: "fallback" };
}
