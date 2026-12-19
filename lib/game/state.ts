// The whole game state lives here as a reducer. All rules are plain code.

import {
  LEVELS,
  MAX_LEVEL,
  SCORE,
  STARTING_LIVES,
  buildCaseForLevel,
  detectTopic,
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
}

export type GameAction =
  | { type: "START_RUN" }
  | { type: "BEGIN_CASE" }
  | { type: "OPEN_SUSPECT"; suspectId: string }
  | { type: "CLOSE_SUSPECT" }
  | { type: "ASK"; text: string; topic?: QuestionTopic }
  | { type: "ACCUSE"; suspectId: string; clueId: string }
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

    // Ask a suspect a question: costs one question, may reveal a clue.
    case "ASK": {
      if (state.phase !== "interrogating" || state.questionsLeft <= 0) return state;
      const suspect = state.currentCase.suspects.find((s) => s.id === state.activeSuspectId);
      const text = action.text.trim();
      if (!suspect || !text) return state;

      const topic = action.topic ?? detectTopic(text);
      const clue = state.currentCase.clues.find(
        (c) => c.foundFrom.suspectId === suspect.id && c.foundFrom.topic === topic,
      );
      const isNew = !!clue && !state.foundClueIds.includes(clue.id);

      const history = state.chats[suspect.id] ?? [];
      const n = history.length;
      const messages: ChatMessage[] = [
        ...history,
        { id: `${suspect.id}-${n}`, from: "player", text },
        { id: `${suspect.id}-${n + 1}`, from: "suspect", text: suspect.answers[topic], clueId: isNew ? clue!.id : undefined },
      ];
      return {
        ...state,
        questionsLeft: state.questionsLeft - 1,
        chats: { ...state.chats, [suspect.id]: messages },
        foundClueIds: isNew ? [...state.foundClueIds, clue!.id] : state.foundClueIds,
      };
    }

    // Accuse a suspect using one clue as proof.
    case "ACCUSE": {
      if (state.phase !== "interrogating") return state;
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
        score: state.score + SCORE.wrongAccusation,
        verdict: outOfQuestions
          ? { kind: "failed", message: "The accusation fell apart and you have no questions left. The case goes cold." }
          : { kind: "wrong", message: "The evidence doesn't hold up. Keep digging with the questions you have left." },
      };
    }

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
