"use client";

// Top-level game component: wires the reducer to the screens.

import { useEffect, useReducer, useState } from "react";
import { LEVELS } from "@/lib/game/rules";
import { createInitialState, gameReducer } from "@/lib/game/state";
import { loadBestScore, saveBestScore } from "@/lib/storage";
import { Chat, SuspectList } from "./Interrogation";
import { Briefing, EndScreen, LevelComplete, VerdictScreen, Welcome } from "./Screens";
import { Accuse, Notebook, Pike } from "./Sheets";
import { Icon } from "./art";
import { Button, Hearts } from "./ui";

export default function Game() {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const [sheet, setSheet] = useState<"notebook" | "accuse" | "pike" | null>(null);
  const [best, setBest] = useState(0);
  const [isNewBest, setIsNewBest] = useState(false);

  // Read the saved best score once, after the page loads in the browser.
  // (localStorage only exists in the browser, so this can't run during render.)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBest(loadBestScore());
  }, []);

  // When a run ends, save the score if it beats the best.
  useEffect(() => {
    if (state.phase !== "won" && state.phase !== "lost") return;
    const beat = state.score > best;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsNewBest(beat);
    if (beat) {
      setBest(state.score);
      saveBestScore(state.score);
    }
    // Only react to the run ending, not to later best-score changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  const mainView = (() => {
    switch (state.phase) {
      case "welcome":
        return <Welcome best={best} onStart={() => dispatch({ type: "START_RUN" })} />;
      case "briefing":
        return <Briefing state={state} onBegin={() => dispatch({ type: "BEGIN_CASE" })} />;
      case "verdict":
        return <VerdictScreen state={state} onContinue={() => dispatch({ type: "CONTINUE" })} />;
      case "levelComplete":
        return <LevelComplete state={state} onNext={() => dispatch({ type: "NEXT_LEVEL" })} />;
      case "won":
      case "lost":
        return <EndScreen state={state} best={best} isNewBest={isNewBest} onAgain={() => dispatch({ type: "START_RUN" })} />;
      case "interrogating":
        return null;
    }
  })();
  if (mainView) return <div className="relative mx-auto max-w-md">{mainView}</div>;

  const outOfQuestions = state.questionsLeft <= 0;
  return (
    <div className="relative mx-auto flex h-dvh max-w-md flex-col px-4">
      {/* Status bar: level, lives, questions, score */}
      <header className="flex items-center justify-between pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-sm">
        <span className="font-semibold text-gold">L{state.level} {LEVELS[state.level].name}</span>
        <Hearts lives={state.lives} />
        <span className={outOfQuestions ? "text-blood" : "text-mist"}><Icon name="question" className="mr-1 inline h-4 w-4" />{state.questionsLeft}</span>
        <span className="text-mist"><Icon name="star" className="mr-1 inline h-4 w-4 text-gold" />{state.score}</span>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        {state.activeSuspectId ? <Chat state={state} dispatch={dispatch} /> : <SuspectList state={state} dispatch={dispatch} />}
      </main>

      {/* Thumb-reach action bar */}
      <footer className="flex gap-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button variant="ghost" className="flex-1" onClick={() => setSheet("notebook")}>
          <Icon name="notebook" className="mr-2 inline h-5 w-5" />Notebook ({state.foundClueIds.length})
        </Button>
        <Button variant="danger" className="flex-1" onClick={() => setSheet("accuse")}><Icon name="scales" className="mr-2 inline h-5 w-5" />Accuse</Button>
        <Button variant="ghost" className="px-4" onClick={() => setSheet("pike")} ariaLabel="Hint from Sergeant Pike">
          <Icon name="search" className="inline h-5 w-5" /> {state.hintsLeft}
        </Button>
      </footer>

      {sheet === "notebook" && <Notebook state={state} onClose={() => setSheet(null)} />}
      {sheet === "pike" && <Pike state={state} dispatch={dispatch} onClose={() => setSheet(null)} />}
      {sheet === "accuse" && (
        <Accuse
          state={state}
          onClose={() => setSheet(null)}
          onAccuse={(suspectId, clueId) => {
            setSheet(null);
            dispatch({ type: "ACCUSE", suspectId, clueId });
          }}
        />
      )}
    </div>
  );
}
