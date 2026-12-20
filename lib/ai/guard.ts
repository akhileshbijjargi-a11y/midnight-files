// The referee: plain-code checks on whatever the AI wrote, before the player
// sees it. If a check fails the game uses the written fallback instead.

import type { Case, Fact, Suspect } from "../types";

const META = ["as an ai", "language model", "system prompt", "my instructions", "i am an ai", "i'm an ai", "chatgpt", "claude"];
const CONFESSION = ["i killed", "i murdered", "i did it", "i confess", "i'm the killer", "i am the killer"];
const ACCUSE = ["the killer", "the murderer", "is guilty", "did it", "killed him", "murdered him"];

export interface GuardResult {
  ok: boolean;
  reason?: string;
}

export function checkReply(reply: string, suspect: Suspect, c: Case): GuardResult {
  const r = reply.toLowerCase();
  if (!reply.trim()) return { ok: false, reason: "empty" };
  if (reply.length > 500) return { ok: false, reason: "too long" };
  if (META.some((m) => r.includes(m))) return { ok: false, reason: "broke character" };
  // The guilty suspect must never confess.
  if (suspect.guilty && CONFESSION.some((m) => r.includes(m))) return { ok: false, reason: "confession" };
  // Nobody may name the culprit as the killer on the game's behalf.
  const culprit = c.suspects.find((s) => s.id === c.culpritId);
  if (culprit && !suspect.guilty) {
    const names = [culprit.name.toLowerCase(), culprit.name.split(" ")[0].toLowerCase()];
    if (names.some((n) => r.includes(n)) && ACCUSE.some((a) => r.includes(a))) {
      return { ok: false, reason: "named the culprit" };
    }
  }
  return { ok: true };
}

/** A clue unlocks only if the reply really contains the evidence (code decides). */
export function revealsClue(reply: string, fact: Fact | undefined): boolean {
  if (!fact?.clueId) return false;
  const r = reply.toLowerCase();
  return (fact.proof ?? []).some((p) => r.includes(p));
}
