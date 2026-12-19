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
  /** Asking this suspect this topic reveals the clue. */
  foundFrom: { suspectId: string; topic: QuestionTopic };
  /**
   * If set, the clue genuinely proves this suspect did it.
   * Clues without it are red herrings or merely circumstantial.
   */
  pointsTo?: string;
}

/** A person of interest. */
export interface Suspect {
  id: string;
  name: string;
  role: string; // one-line description shown on the case card
  initials: string; // used by the portrait placeholder
  /** What the suspect says for each question topic. */
  answers: Record<QuestionTopic, string>;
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
