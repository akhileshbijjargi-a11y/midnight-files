// The whole game state lives here as a reducer. All rules are plain code.

import {
  LEVELS,
  MAX_LEVEL,
  SCORE,
  HINTS_PER_CASE,
  STARTING_LIVES,
  buildCaseForLevel,
  scoreSolvedCase,
  type LevelNumber,
  type ScoreBreakdown,
} from "./rules";
import type { Case, QuestionTopic } from "../types";

/** Which screen the player is on. */
export type Phase =
  | "welcome"
  | "briefing"
  | "interrogating"
  | "verdict"
  | "levelComplete"
  | "won"
  | "lost";

export interface ChatMessage {
  id: string;
  from: "player" | "suspect";
  text: string;
  /** Set on a suspect reply that revealed a new clue. */
  clueId?: string;
  /** Where a suspect reply came from: the AI model, or the offline written answer. */
  source?: "ai" | "fallback";
}

/** Result of an accusation (or giving up). */
export interface Verdict {
  kind: "solved" | "wrong" | "failed";
  message: string;
  breakdown?: ScoreBreakdown;
}

export interface GameState {
  phase: Phase;
  level: LevelNumber;
  lives: number;
  score: number;
  currentCase: Case;
  questionsLeft: number;
  activeSuspectId: string | null;
  chats: Record<string, ChatMessage[]>;
  foundClueIds: string[];
  verdict: Verdict | null;
  /** A question waiting for the AI's reply (token lets us ignore stale replies). */
  pending: { suspectId: string; token: number } | null;
  /** Wrong accusations in this case: used to ease the AI's difficulty. */
  wrongThisCase: number;
  /** Hints Sergeant Pike can still give in this case, and the ones already given. */
  hintsLeft: number;
  hints: string[];
}

export type GameAction =
  | { type: "START_RUN" }
  | { type: "BEGIN_CASE" }
  | { type: "OPEN_SUSPECT"; suspectId: string }
  | { type: "CLOSE_SUSPECT" }
  | { type: "ASK"; text: string; token: number; topic?: QuestionTopic }
  | { type: "REPLY"; suspectId: string; token: number; text: string; clueId: string | null; source: "ai" | "fallback" }
  | { type: "ACCUSE"; suspectId: string; clueId: string }
  | { type: "HINT_USED" }
  | { type: "HINT_REPLY"; text: string }
  | { type: "GIVE_UP" }
  | { type: "CONTINUE" }
  | { type: "NEXT_LEVEL" }
  | { type: "RESET" };

/** Fresh per-case fields for a level (used at run start, next level and retry). */
function caseFields(level: LevelNumber) {
  const currentCase = buildCaseForLevel(level);
  return {
    level,
    currentCase,
    questionsLeft: currentCase.questionLimit,
    activeSuspectId: null,
    chats: {},
    foundClueIds: [],
    verdict: null,
    pending: null,
    wrongThisCase: 0,
    hintsLeft: HINTS_PER_CASE,
    hints: [],
  };
}

export function createInitialState(): GameState {
  return { phase: "welcome", lives: STARTING_LIVES, score: 0, ...caseFields(1) };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    // Begin a brand-new run from level 1.
    case "START_RUN":
      return { ...createInitialState(), phase: "briefing" };

    // Leave the case card and start questioning.
    case "BEGIN_CASE":
      return { ...state, phase: "interrogating" };

    case "OPEN_SUSPECT":
      return { ...state, activeSuspectId: action.suspectId };

    case "CLOSE_SUSPECT":
      return { ...state, activeSuspectId: null };

    // Ask a suspect a question: spends one question now; the AI's reply
    // arrives later as a REPLY action.
    case "ASK": {
      if (state.phase !== "interrogating" || state.questionsLeft <= 0 || state.pending) return state;
      const suspect = state.currentCase.suspects.find((s) => s.id === state.activeSuspectId);
      const text = action.text.trim();
      if (!suspect || !text) return state;
      const history = state.chats[suspect.id] ?? [];
      return {
        ...state,
        questionsLeft: state.questionsLeft - 1,
        pending: { suspectId: suspect.id, token: action.token },
        chats: {
          ...state.chats,
          [suspect.id]: [...history, { id: `${suspect.id}-${history.length}`, from: "player", text }],
        },
      };
    }

    // The suspect's answer arrived. Ignored if the case has moved on.
    case "REPLY": {
      if (!state.pending || state.pending.token !== action.token) return state;
      const clue = action.clueId ? state.currentCase.clues.find((c) => c.id === action.clueId) : undefined;
      const isNew = !!clue && !state.foundClueIds.includes(clue.id);
      const history = state.chats[action.suspectId] ?? [];
      return {
        ...state,
        pending: null,
        chats: {
          ...state.chats,
          [action.suspectId]: [
            ...history,
            { id: `${action.suspectId}-${history.length}`, from: "suspect", text: action.text, clueId: isNew ? clue!.id : undefined, source: action.source },
          ],
        },
        foundClueIds: isNew ? [...state.foundClueIds, clue!.id] : state.foundClueIds,
      };
    }

    // Accuse a suspect using one clue as proof.
    case "ACCUSE": {
      if (state.phase !== "interrogating" || state.pending) return state;
      const { currentCase } = state;
      const clue = currentCase.clues.find((c) => c.id === action.clueId);
      if (!clue || !state.foundClueIds.includes(clue.id)) return state;

      // Correct only if it is the culprit AND the clue really proves it.
      const correct = action.suspectId === currentCase.culpritId && clue.pointsTo === currentCase.culpritId;
      if (correct) {
        const breakdown = scoreSolvedCase(state.questionsLeft, state.foundClueIds.length);
        return {
          ...state,
          phase: "verdict",
          score: state.score + breakdown.total,
          verdict: {
            kind: "solved",
            message: `Case closed. ${currentCase.suspects.find((s) => s.id === currentCase.culpritId)!.name} did it.`,
            breakdown,
          },
        };
      }

      // Wrong: lose a life and 30 points. With no questions left the case is over.
      const outOfQuestions = state.questionsLeft <= 0;
      return {
        ...state,
        phase: "verdict",
        lives: state.lives - 1,
        wrongThisCase: state.wrongThisCase + 1,
        score: state.score + SCORE.wrongAccusation,
        verdict: outOfQuestions
          ? { kind: "failed", message: "The accusation fell apart and you have no questions left. The case goes cold." }
          : { kind: "wrong", message: "The evidence doesn't hold up. Keep digging with the questions you have left." },
      };
    }

    // Ask Sergeant Pike for a hint: limited per case, and it costs points.
    case "HINT_USED":
      if (state.phase !== "interrogating" || state.hintsLeft <= 0) return state;
      return { ...state, hintsLeft: state.hintsLeft - 1, score: state.score + SCORE.hint };

    case "HINT_REPLY":
      return { ...state, hints: [...state.hints, action.text] };

    // Give up once questions run out: lose a life, case goes cold.
    case "GIVE_UP":
      if (state.phase !== "interrogating" || state.questionsLeft > 0) return state;
      return {
        ...state,
        phase: "verdict",
        lives: state.lives - 1,
        verdict: { kind: "failed", message: "Out of questions. The case goes cold." },
      };

    // Leave the verdict screen.
    case "CONTINUE": {
      const v = state.verdict;
      if (state.phase !== "verdict" || !v) return state;
      if (v.kind === "solved") {
        return { ...state, phase: state.level >= MAX_LEVEL ? "won" : "levelComplete" };
      }
      if (state.lives <= 0) return { ...state, phase: "lost" };
      if (v.kind === "wrong") return { ...state, phase: "interrogating", verdict: null };
      // Failed case with lives left: retry the same level with fresh questions.
      return { ...state, ...caseFields(state.level), phase: "briefing" };
    }

    case "NEXT_LEVEL": {
      if (state.level >= MAX_LEVEL) return state;
      return { ...state, ...caseFields((state.level + 1) as LevelNumber), phase: "briefing" };
    }

    case "RESET":
      return createInitialState();
  }
}

export { LEVELS };
