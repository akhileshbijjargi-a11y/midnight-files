"use client";

// The interrogation screen: pick a suspect, then chat with them.

import { useEffect, useRef, useState } from "react";
import { askSuspect, nextToken } from "@/lib/ai/client";
import { QUICK_QUESTIONS } from "@/lib/game/rules";
import type { QuestionTopic } from "@/lib/types";
import type { GameAction, GameState } from "@/lib/game/state";
import { Icon } from "./art";
import { Button, Portrait } from "./ui";

export function SuspectList({ state, dispatch }: { state: GameState; dispatch: (a: GameAction) => void }) {
  const { suspects } = state.currentCase;
  return (
    <div className="space-y-3">
      <p className="text-sm text-mist">Tap a suspect to question them.</p>
      {suspects.map((s) => {
        const asked = (state.chats[s.id]?.length ?? 0) / 2;
        return (
          <button
            key={s.id}
            onClick={() => dispatch({ type: "OPEN_SUSPECT", suspectId: s.id })}
            className="flex min-h-20 w-full items-center gap-3 rounded-2xl border border-line bg-panel/70 p-3 text-left active:bg-line"
          >
            <Portrait suspect={s} size={60} />
            <div className="flex-1">
              <div className="text-lg font-semibold">{s.name}</div>
              <div className="text-sm text-mist">{s.role}</div>
            </div>
            {asked > 0 && <span className="rounded-full bg-night px-2 py-1 text-xs text-gold">{asked} asked</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Chat({ state, dispatch }: { state: GameState; dispatch: (a: GameAction) => void }) {
  const suspect = state.currentCase.suspects.find((s) => s.id === state.activeSuspectId)!;
  const messages = state.chats[suspect.id] ?? [];
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const noQuestions = state.questionsLeft <= 0;
  const busy = !!state.pending;

  // Ask: spend the question now, then wait for the AI suspect's reply.
  async function ask(question: string, topic?: QuestionTopic) {
    if (busy || noQuestions || !question.trim()) return;
    const token = nextToken();
    const history = messages.map((m) => ({ from: m.from, text: m.text }));
    dispatch({ type: "ASK", text: question, topic, token });
    const result = await askSuspect(state.currentCase, {
      question,
      topic,
      suspectId: suspect.id,
      level: state.level,
      struggling: state.lives <= 1 || state.wrongThisCase > 0,
      history,
    });
    dispatch({ type: "REPLY", suspectId: suspect.id, token, text: result.reply, clueId: result.clueId, source: result.source });
  }

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, busy]);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center gap-3">
        <button onClick={() => dispatch({ type: "CLOSE_SUSPECT" })} className="flex min-h-12 items-center gap-1 rounded-xl border border-line bg-panel px-3 text-sm active:bg-line">
          <Icon name="back" className="h-4 w-4" /> Back
        </button>
        <Portrait suspect={suspect} size={44} />
        <div>
          <div className="font-semibold leading-tight">{suspect.name}</div>
          <div className="text-xs text-mist">{suspect.role}</div>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pb-2">
        {messages.length === 0 && <p className="pt-6 text-center text-sm text-mist">Ask {suspect.name.split(" ")[0]} something.</p>}
        {messages.map((m) => {
          const clue = m.clueId ? state.currentCase.clues.find((c) => c.id === m.clueId) : null;
          const mine = m.from === "player";
          return (
            <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] ${mine ? "rounded-br-sm bg-gold text-ink" : "rounded-bl-sm border border-line bg-panel"}`}>
                {m.text}
              </div>
              {!mine && m.source === "ai" && <span className="mt-0.5 text-[10px] tracking-widest text-mist/70 uppercase">AI suspect</span>}
              {clue && <div className="mt-1 rounded-full bg-gold/15 px-3 py-1 text-xs text-gold"><Icon name="pin" className="mr-1 inline h-3.5 w-3.5" />New clue: {clue.title}</div>}
            </div>
          );
        })}
        {busy && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm border border-line bg-panel px-4 py-3 text-mist" aria-label="Suspect is thinking">
              <span className="animate-pulse">● ● ●</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {noQuestions ? (
        <div className="space-y-2 rounded-2xl border border-blood/50 bg-blood/10 p-3 text-center text-sm">
          No questions left. Make your final accusation, or give up.
          <Button variant="ghost" className="mt-2 w-full" onClick={() => dispatch({ type: "GIVE_UP" })}>Give up (lose a life)</Button>
        </div>
      ) : (
        <>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q.text}
                disabled={busy}
                onClick={() => ask(q.text, q.topic)}
                className="min-h-12 shrink-0 rounded-full border border-line bg-panel px-4 text-sm active:bg-line disabled:opacity-40"
              >
                {q.text}
              </button>
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim() || busy) return;
              ask(text);
              setText("");
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a question…"
              className="min-h-14 min-w-0 flex-1 rounded-2xl border border-line bg-night px-4 text-base outline-none focus:border-gold"
            />
            <Button disabled={!text.trim() || busy} className="px-6">Ask</Button>
          </form>
        </>
      )}
    </div>
  );
}
