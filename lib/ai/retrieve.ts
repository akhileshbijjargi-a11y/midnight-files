// RAG step 1: retrieval. Given a player's question, find the facts in the
// suspect's knowledge base that are most relevant. Pure code, no model call,
// so it runs the same on the server and in the offline fallback.

import { detectTopic } from "../game/rules";
import type { Fact, QuestionTopic, Suspect } from "../types";

const STOP = new Set(["the","a","an","you","your","did","do","does","were","was","is","are","to","of","at","in","on","and","or","it","me","i","my","that","this","for","with","about","tell","please","can","could","would","what","who","how","when","why"]);

/** Lowercase words with very light stemming ("saw"/"seeing" stay distinct on purpose; keywords list both). */
export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9£.']+/g) ?? [])
    .map((w) => w.replace(/'s$/, "").replace(/^\.+|\.+$/g, ""))
    .filter((w) => w && !STOP.has(w));
}

export interface Retrieved {
  fact: Fact;
  score: number;
}

/**
 * Scores each non-secret fact: matching keywords (rarer keywords count more)
 * plus a bonus when the question's topic matches the fact's topic.
 */
export function retrieveFacts(
  suspect: Suspect,
  question: string,
  topic?: QuestionTopic,
  k = 2,
): Retrieved[] {
  const pool = suspect.facts.filter((f) => !f.secret);
  const q = new Set(tokenize(question));
  const t = topic ?? detectTopic(question);

  // Inverse document frequency: a keyword shared by every fact says little.
  const df = new Map<string, number>();
  for (const f of pool) for (const w of new Set(f.keywords)) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = (w: string) => Math.log(1 + pool.length / (df.get(w) ?? 1));

  const scored = pool.map((fact) => {
    let score = 0;
    for (const w of new Set(fact.keywords)) if (q.has(w)) score += idf(w);
    // A word appearing in the fact text itself counts a little.
    const body = new Set(tokenize(fact.text));
    for (const w of q) if (body.has(w) && !fact.keywords.includes(w)) score += 0.3;
    if (t !== "other" && fact.topic === t) score += 3;
    return { fact, score };
  });
  return scored
    .filter((r) => r.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
