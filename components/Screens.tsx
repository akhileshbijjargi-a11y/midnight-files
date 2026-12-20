// Full-screen, non-interactive-gameplay screens: welcome, briefing, verdict,
// level complete and the win / lose endings.

import { LEVELS, SCORE } from "@/lib/game/rules";
import type { GameState } from "@/lib/game/state";
import { CrimeScene, Icon, Skyline } from "./art";
import { Button, Hearts, Portrait } from "./ui";

/** Shared page wrapper: scrollable content with the main action pinned to the bottom. */
function Page({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-4">{children}</div>
      <div className="space-y-3 px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{footer}</div>
    </div>
  );
}

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-2xl border border-line bg-panel/70 p-4">{children}</div>
);

export function Welcome({ best, onStart }: { best: number; onStart: () => void }) {
  return (
    <Page footer={<Button onClick={onStart} className="w-full">Open the first case</Button>}>
      <div className="pt-4 text-center">
        <Skyline className="mx-auto mb-2 w-full" />
        <p className="text-sm tracking-[0.3em] text-gold uppercase">Case files</p>
        <h1 className="mt-1 text-4xl font-bold">Midnight Files</h1>
        <p className="mt-2 text-mist">Question the suspects. Find the proof. Name the killer.</p>
        {best > 0 && <p className="mt-3 text-sm text-gold">Best score: {best}</p>}
      </div>
      <Card>
        <h2 className="font-semibold text-gold">You vs the AI suspects</h2>
        <p className="mt-2 text-sm text-mist">Every suspect is an AI that answers from its own case notes. The killer is told to deflect and lie. The higher the level, the more evasive they get, and if you struggle they loosen up a little.</p>
      </Card>
      <Card>
        <h2 className="font-semibold text-gold">How to play</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-mist">
          <li><Icon name="search" className="mr-1 inline h-4 w-4 text-gold" /> Tap a suspect to question them. Type, or tap a quick question.</li>
          <li><Icon name="question" className="mr-1 inline h-4 w-4 text-gold" /> Every question uses one from your limit.</li>
          <li><Icon name="notebook" className="mr-1 inline h-4 w-4 text-gold" /> Clues land in your notebook. Open it anytime.</li>
          <li><Icon name="search" className="mr-1 inline h-4 w-4 text-gold" /> Stuck? Sergeant Pike, your AI partner, gives hints for a price.</li>
          <li><Icon name="scales" className="mr-1 inline h-4 w-4 text-gold" /> Tap Accuse, pick a suspect, then one clue as proof.</li>
        </ul>
      </Card>
      <Card>
        <h2 className="font-semibold text-gold">Rules</h2>
        <ul className="mt-2 space-y-1.5 text-sm text-mist">
          <li>3 cases: {Object.values(LEVELS).map((l) => `${l.name} (${l.suspects} suspects, ${l.questions} questions)`).join(" · ")}.</li>
          <li>You have 3 lives. A wrong accusation costs one. So does running out of questions.</li>
          <li>Solve all 3 cases with a life left to win.</li>
        </ul>
      </Card>
      <Card>
        <h2 className="font-semibold text-gold">Scoring</h2>
        <ul className="mt-2 space-y-1 text-sm text-mist">
          <li>+{SCORE.solve} solve a case</li>
          <li>+{SCORE.perUnusedQuestion} per unused question</li>
          <li>+{SCORE.perClue} per clue found</li>
          <li>{SCORE.wrongAccusation} per wrong accusation</li>
          <li>{SCORE.hint} per hint from Sergeant Pike (2 per case)</li>
        </ul>
      </Card>
    </Page>
  );
}

export function Briefing({ state, onBegin }: { state: GameState; onBegin: () => void }) {
  const c = state.currentCase;
  return (
    <Page footer={<Button onClick={onBegin} className="w-full">Start interrogation</Button>}>
      <p className="text-xs tracking-[0.3em] text-gold uppercase">
        Level {c.level} · {LEVELS[c.level].name}
      </p>
      <h1 className="text-3xl font-bold">{c.title}</h1>
      <CrimeScene className="w-full rounded-2xl border border-line" />
      <Card>
        <dl className="space-y-2 text-sm">
          <div><dt className="text-xs text-gold uppercase">Victim</dt><dd><b>{c.victim.name}</b> — {c.victim.description}</dd></div>
          <div><dt className="text-xs text-gold uppercase">Scene</dt><dd>{c.scene}</dd></div>
          <div><dt className="text-xs text-gold uppercase">Time</dt><dd>{c.time}</dd></div>
        </dl>
      </Card>
      <Card>
        <h2 className="mb-2 text-xs text-gold uppercase">Timeline</h2>
        <ul className="space-y-1 text-sm text-mist">
          {c.timeline.map((t) => (
            <li key={t.time}><b className="text-white">{t.time}</b> — {t.text}</li>
          ))}
        </ul>
      </Card>
      <h2 className="text-xs text-gold uppercase">Suspects</h2>
      <div className="space-y-2">
        {c.suspects.map((s) => (
          <div key={s.id} className="flex items-center gap-3 rounded-2xl border border-line bg-panel/70 p-3">
            <Portrait suspect={s} />
            <div>
              <div className="font-semibold">{s.name}</div>
              <div className="text-sm text-mist">{s.role}</div>
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-mist">You have {c.questionLimit} questions. Use them wisely.</p>
    </Page>
  );
}

export function VerdictScreen({ state, onContinue }: { state: GameState; onContinue: () => void }) {
  const v = state.verdict!;
  const b = v.breakdown;
  const title = { solved: "Case solved", wrong: "Wrong call", failed: "Case gone cold" }[v.kind];
  return (
    <Page footer={<Button onClick={onContinue} className="w-full">{v.kind === "wrong" && state.lives > 0 ? "Back to the case" : "Continue"}</Button>}>
      <div className="pt-10 text-center">
        <Icon name={v.kind === "solved" ? "search" : "scales"} className={`mx-auto h-16 w-16 ${v.kind === "solved" ? "text-gold" : "text-blood"}`} />
        <h1 className={`mt-3 text-3xl font-bold ${v.kind === "solved" ? "text-gold" : "text-blood"}`}>{title}</h1>
        <p className="mt-2 text-mist">{v.message}</p>
      </div>
      {b && (
        <Card>
          <ScoreLines rows={[
            ["Case solved", b.solve],
            [`Unused questions (${state.questionsLeft})`, b.unusedQuestions],
            [`Clues found (${state.foundClueIds.length})`, b.clues],
          ]} total={b.total} />
        </Card>
      )}
      {!b && <p className="text-center text-sm text-mist">{SCORE.wrongAccusation} points · {state.lives} {state.lives === 1 ? "life" : "lives"} left</p>}
    </Page>
  );
}

function ScoreLines({ rows, total }: { rows: [string, number][]; total: number }) {
  return (
    <div className="space-y-1.5 text-sm">
      {rows.map(([k, n]) => (
        <div key={k} className="flex justify-between text-mist"><span>{k}</span><span>+{n}</span></div>
      ))}
      <div className="flex justify-between border-t border-line pt-2 font-semibold"><span>This case</span><span className="text-gold">+{total}</span></div>
    </div>
  );
}

export function LevelComplete({ state, onNext }: { state: GameState; onNext: () => void }) {
  const next = LEVELS[(state.level + 1) as 2 | 3];
  return (
    <Page footer={<Button onClick={onNext} className="w-full">Next case: {next.name}</Button>}>
      <div className="pt-10 text-center">
        <p className="text-sm tracking-[0.3em] text-gold uppercase">Level {state.level} complete</p>
        <h1 className="mt-2 text-3xl font-bold">Well done, detective</h1>
        <p className="mt-6 text-sm text-mist">Running total</p>
        <p className="text-6xl font-bold text-gold">{state.score}</p>
        <p className="mt-4 text-mist">Lives left: <Hearts lives={state.lives} /></p>
      </div>
    </Page>
  );
}

export function EndScreen({
  state, best, isNewBest, onAgain,
}: { state: GameState; best: number; isNewBest: boolean; onAgain: () => void }) {
  const won = state.phase === "won";
  return (
    <Page footer={<Button onClick={onAgain} className="w-full">Play again</Button>}>
      <div className="pt-10 text-center">
        <Skyline className="mx-auto w-full" />
        <h1 className={`mt-3 text-3xl font-bold ${won ? "text-gold" : "text-blood"}`}>{won ? "All cases solved" : "Out of lives"}</h1>
        <p className="mt-2 text-mist">{won ? "The city sleeps easier tonight." : "The trail went cold. The city keeps its secrets."}</p>
        <p className="mt-6 text-sm text-mist">Final score</p>
        <p className="text-6xl font-bold text-gold">{state.score}</p>
        <p className="mt-3 text-sm text-mist">{isNewBest ? "New best score!" : `Best score: ${best}`}</p>
      </div>
    </Page>
  );
}
