// Core data types for Midnight Files. Everything here is plain data –
// the game rules (see lib/game) never depend on AI.

/** The kinds of question a player can ask. Free text is mapped onto one of these. */
export type QuestionTopic =
  | "whereabouts" // "Where were you at 10 PM?"
  | "witnessed" // "Who did you see?"
  | "relationship" // "Did you know the victim?"
  | "activity" // "What were you doing at the time?"
  | "other"; // anything we can't classify

/** One entry on the public timeline of the night. */
export interface TimelineEvent {
  time: string; // e.g. "9:45 PM"
  text: string;
}

/** A piece of evidence the player can collect in the notebook. */
export interface Clue {
  id: string;
  title: string;
  detail: string;
  /**
   * If set, the clue genuinely proves this suspect did it.
   * Clues without it are red herrings or merely circumstantial.
   */
  pointsTo?: string;
}

/**
 * One entry in a suspect's knowledge base (the documents the AI retrieves from).
 * Facts are written in the suspect's own voice.
 */
export interface Fact {
  id: string;
  text: string; // what the suspect would say, in character
  topic: QuestionTopic; // which kind of question this answers
  keywords: string[]; // words that make this fact relevant to a question
  /** If set, sharing this fact unlocks this clue (decided by code, not the AI). */
  clueId?: string;
  /** Words at least one of which the reply must contain for the clue to unlock. */
  proof?: string[];
  /** Private truth: given to the AI as secret knowledge, never retrievable. */
  secret?: boolean;
}

/** A person of interest. */
export interface Suspect {
  id: string;
  name: string;
  role: string; // one-line description shown on the case card
  initials: string; // used by the portrait placeholder
  /** Canned answers per topic: the offline fallback when the AI is unavailable. */
  answers: Record<QuestionTopic, string>;
  /** Personality and speaking style, fed to the AI. */
  persona: string;
  /** True for the killer: the AI is told to deflect and lie. */
  guilty?: boolean;
  /** The suspect's knowledge base for retrieval (RAG). */
  facts: Fact[];
}

/** A full playable case. */
export interface Case {
  id: string;
  level: 1 | 2 | 3;
  title: string;
  victim: { name: string; description: string };
  scene: string;
  time: string;
  suspects: Suspect[];
  clues: Clue[];
  timeline: TimelineEvent[];
  culpritId: string;
  questionLimit: number;
}
