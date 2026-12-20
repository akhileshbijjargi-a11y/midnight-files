// Picks which model the agents use. If a Google Gemini key is set (free from
// Google AI Studio, no card needed) use Gemini directly; otherwise fall back
// to Vercel AI Gateway. Server-only: keys never reach the phone.

import { google } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

export function getModel(): LanguageModel {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return google(process.env.GEMINI_MODEL ?? "gemini-2.5-flash");
  }
  return process.env.AI_MODEL ?? "anthropic/claude-haiku-5-5";
}
