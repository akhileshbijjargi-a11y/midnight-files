"use client";

// Bottom sheets: the notebook (clue list) and the accusation flow.

import { useState } from "react";
import type { GameAction, GameState } from "@/lib/game/state";
import { SCORE } from "@/lib/game/rules";
import { Icon } from "./art";
import { Button, Portrait } from "./ui";

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end bg-black/60" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-auto flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-3xl border border-line bg-night p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gold">{title}</h2>
          <button onClick={onClose} className="min-h-12 min-w-12 rounded-xl text-2xl text-mist active:bg-line" aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** The notebook: every clue found so far. */
export function Notebook({ state, onClose }: { state: GameState; onClose: () => void }) {
  const found = state.currentCase.clues.filter((c) => state.foundClueIds.includes(c.id));
  return (
    <Sheet title="Notebook" onClose={onClose}>
      <div className="space-y-2 overflow-y-auto">
        {found.length === 0 && <p className="py-6 text-center text-mist">No clues yet. Question the suspects.</p>}
        {found.map((c) => (
          <div key={c.id} className="rounded-2xl border border-line bg-panel p-3">
            <div className="font-semibold"><Icon name="pin" className="mr-1 inline h-4 w-4 text-gold" />{c.title}</div>
            <div className="mt-1 text-sm text-mist">{c.detail}</div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

/** Accusation: pick a suspect, then pick one clue as proof. */
export function Accuse({
  state, onClose, onAccuse,
}: { state: GameState; onClose: () => void; onAccuse: (suspectId: string, clueId: string) => void }) {
  const [suspectId, setSuspectId] = useState<string | null>(null);
  const [clueId, setClueId] = useState<string | null>(null);
  const found = state.currentCase.clues.filter((c) => state.foundClueIds.includes(c.id));
  const suspect = state.currentCase.suspects.find((s) => s.id === suspectId);

  return (
    <Sheet title={suspect ? `Proof against ${suspect.name}` : "Who did it?"} onClose={onClose}>
      {!suspect ? (
        <div className="space-y-2 overflow-y-auto">
          {state.currentCase.suspects.map((s) => (
            <button key={s.id} onClick={() => setSuspectId(s.id)} className="flex min-h-18 w-full items-center gap-3 rounded-2xl border border-line bg-panel p-3 text-left active:bg-line">
              <Portrait suspect={s} />
              <div><div className="font-semibold">{s.name}</div><div className="text-sm text-mist">{s.role}</div></div>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="space-y-2 overflow-y-auto">
            {found.length === 0 && <p className="py-6 text-center text-mist">You have no clues to present yet. Go back and ask more questions.</p>}
            {found.map((c) => (
              <button
                key={c.id}
                onClick={() => setClueId(c.id)}
                className={`w-full rounded-2xl border p-3 text-left ${clueId === c.id ? "border-gold bg-gold/10" : "border-line bg-panel"}`}
              >
                <div className="font-semibold">{c.title}</div>
                <div className="mt-1 text-sm text-mist">{c.detail}</div>
              </button>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Button variant="ghost" onClick={() => { setSuspectId(null); setClueId(null); }}>Back</Button>
            <Button variant="danger" disabled={!clueId} className="flex-1" onClick={() => onAccuse(suspect.id, clueId!)}>
              Accuse {suspect.name.split(" ")[0]}
            </Button>
          </div>
        </>
      )}
    </Sheet>
  );
}

/** Sergeant Pike, the AI hint agent. Each hint costs points and there are only a few per case. */
export function Pike({
  state, dispatch, onClose,
}: { state: GameState; dispatch: (a: GameAction) => void; onClose: () => void }) {
  const [loading, setLoading] = useState(false);

  async function ask() {
    if (loading || state.hintsLeft <= 0) return;
    setLoading(true);
    dispatch({ type: "HINT_USED" });
    let text = "Keep your eyes open, rookie.";
    try {
      const res = await fetch("/api/hint", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          level: state.level,
          foundClueIds: state.foundClueIds,
          questionedIds: Object.keys(state.chats),
          questionsLeft: state.questionsLeft,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) text = (await res.json()).text;
    } catch {
      // keep the default line
    }
    dispatch({ type: "HINT_REPLY", text });
    setLoading(false);
  }

  return (
    <Sheet title="Sergeant Pike" onClose={onClose}>
      <p className="mb-3 text-sm text-mist">Your partner on the force. He only knows what you have found, so he can&apos;t give away the killer.</p>
      <div className="space-y-2 overflow-y-auto">
        {state.hints.map((h, i) => (
          <div key={i} className="rounded-2xl rounded-bl-sm border border-line bg-panel p-3 text-[15px]">{h}</div>
        ))}
        {loading && <div className="animate-pulse text-mist">Pike is thinking…</div>}
      </div>
      <Button className="mt-3 w-full" disabled={loading || state.hintsLeft <= 0} onClick={ask}>
        {state.hintsLeft > 0 ? `Ask for a hint (${SCORE.hint} pts, ${state.hintsLeft} left)` : "No hints left"}
      </Button>
    </Sheet>
  );
}
