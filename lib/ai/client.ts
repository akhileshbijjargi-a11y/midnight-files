// Browser side: call /api/ask, and if the network or server fails use the
// same offline fallback so the game never stalls.

import { fallbackAnswer, type AskInput, type AskResult } from "./answer";
import type { Case } from "../types";

// A counter that lives for the whole page session, so every question gets a unique token.
let counter = 0;
export function nextToken(): number {
  counter += 1;
  return counter;
}

export async function askSuspect(c: Case, input: AskInput): Promise<AskResult> {
  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as AskResult;
  } catch {
    return { ...fallbackAnswer(c, input), note: "offline" };
  }
}
