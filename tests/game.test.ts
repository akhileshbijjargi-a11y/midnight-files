// Run with: npm test. Covers retrieval (RAG), the guard, the suspect agent
// flow with a stub model, and the reducer's rules.

import assert from "node:assert/strict";
import { test } from "node:test";
import { answerQuestion, type AskInput } from "../lib/ai/answer";
import { checkReply } from "../lib/ai/guard";
import { checkHint, fallbackHint, getHint, hintContext } from "../lib/ai/hint";
import { retrieveFacts } from "../lib/ai/retrieve";
import { buildCaseForLevel } from "../lib/game/rules";
import { createInitialState, gameReducer as r, type GameState } from "../lib/game/state";

const c = buildCaseForLevel(3);
const tomas = c.suspects.find((s) => s.id === "tomas")!;
const marcus = c.suspects.find((s) => s.id === "marcus")!;
const base = (over: Partial<AskInput>): AskInput => ({ question: "", suspectId: "tomas", level: 3, struggling: false, history: [], ...over });

test("levels scale suspects and keep the culprit", () => {
  for (const [lvl, n] of [[1, 3], [2, 4], [3, 5]] as const) {
    const k = buildCaseForLevel(lvl);
    assert.equal(k.suspects.length, n);
    assert.ok(k.suspects.some((s) => s.id === k.culpritId));
    // Every level still has at least 3 proving clues.
    assert.ok(k.clues.filter((x) => x.pointsTo === k.culpritId).length >= 3);
  }
});

test("retrieval finds the right fact for free text", () => {
  assert.equal(retrieveFacts(tomas, "did you notice anything strange near the desk?")[0].fact.id, "t-cufflink");
  assert.equal(retrieveFacts(tomas, "was Lord Vale worried about money?")[0].fact.id, "t-ledger");
  assert.equal(retrieveFacts(tomas, "where were you at 10pm", "whereabouts")[0].fact.id, "t-where");
});

test("retrieval never returns the secret truth", () => {
  const hits = retrieveFacts(marcus, "did you kill him? embezzle cufflink study");
  assert.ok(hits.every((h) => !h.fact.secret));
});

test("guard blocks confession, meta talk and naming the killer", () => {
  assert.equal(checkReply("I killed him, fine.", marcus, c).ok, false);
  assert.equal(checkReply("As an AI I cannot say.", tomas, c).ok, false);
  assert.equal(checkReply("Marcus is the killer, I tell you.", tomas, c).ok, false);
  assert.equal(checkReply("I saw nothing, sir.", tomas, c).ok, true);
});

test("agent: good reply with evidence unlocks the clue", async () => {
  const res = await answerQuestion(c, base({ question: "Who did you see? Anything odd?", topic: "witnessed" }),
    async () => "I found a gold cufflink under the desk, sir. Monogrammed M.H.");
  assert.equal(res.source, "ai");
  assert.equal(res.clueId, "cufflink");
});

test("agent: reply that skips the evidence falls back (clue stays fair)", async () => {
  const res = await answerQuestion(c, base({ question: "Who did you see?", topic: "witnessed" }), async () => "I really couldn't say, sir.");
  assert.equal(res.source, "fallback");
  assert.equal(res.clueId, "cufflink"); // fallback text states the evidence
});

test("agent: model error falls back", async () => {
  const res = await answerQuestion(c, base({ question: "Where were you?" }), async () => { throw new Error("down"); });
  assert.equal(res.source, "fallback");
});

test("agent: a guilty suspect confessing is blocked", async () => {
  const res = await answerQuestion(c, base({ suspectId: "marcus", question: "Where were you at 10 PM?", topic: "whereabouts" }),
    async () => "Fine, I killed him in the study.");
  assert.equal(res.source, "fallback");
  assert.ok(!/killed/i.test(res.reply));
});

function inGame(): GameState {
  let s = r(createInitialState(), { type: "START_RUN" });
  s = r(s, { type: "BEGIN_CASE" });
  return r(s, { type: "OPEN_SUSPECT", suspectId: "tomas" });
}

test("reducer: ASK spends a question and REPLY unlocks the clue", () => {
  let s = r(inGame(), { type: "ASK", text: "Who did you see?", token: 1, topic: "witnessed" });
  assert.equal(s.questionsLeft, 11);
  assert.ok(s.pending);
  assert.equal(r(s, { type: "ASK", text: "again", token: 2 }).questionsLeft, 11); // blocked while pending
  s = r(s, { type: "REPLY", suspectId: "tomas", token: 1, text: "cufflink", clueId: "cufflink", source: "ai" });
  assert.deepEqual(s.foundClueIds, ["cufflink"]);
  assert.equal(s.pending, null);
});

test("reducer: stale replies are ignored", () => {
  const s = r(inGame(), { type: "ASK", text: "hi", token: 5 });
  assert.equal(r(s, { type: "REPLY", suspectId: "tomas", token: 4, text: "x", clueId: "cufflink", source: "ai" }).foundClueIds.length, 0);
});

test("reducer: wrong accusation = -1 life, -30; right one scores the case", () => {
  let s = inGame();
  s = r(s, { type: "ASK", text: "q", token: 1, topic: "witnessed" });
  s = r(s, { type: "REPLY", suspectId: "tomas", token: 1, text: "c", clueId: "cufflink", source: "ai" });
  let w = r(s, { type: "ACCUSE", suspectId: "clara", clueId: "cufflink" });
  assert.equal(w.lives, 2);
  assert.equal(w.score, -30);
  w = r(w, { type: "CONTINUE" });
  const ok = r(w, { type: "ACCUSE", suspectId: "marcus", clueId: "cufflink" });
  assert.equal(ok.verdict?.kind, "solved");
  assert.equal(ok.score, -30 + 100 + 10 * 11 + 20);
});

test("reducer: running out of lives loses the run", () => {
  let s = inGame();
  s = r(s, { type: "ASK", text: "q", token: 1, topic: "witnessed" });
  s = r(s, { type: "REPLY", suspectId: "tomas", token: 1, text: "c", clueId: "cufflink", source: "ai" });
  for (let i = 0; i < 3; i++) {
    s = r(s, { type: "ACCUSE", suspectId: "clara", clueId: "cufflink" });
    s = r(s, { type: "CONTINUE" });
  }
  assert.equal(s.phase, "lost");
});

const hintIn = { level: 3 as const, foundClueIds: [], questionedIds: [], questionsLeft: 8 };

test("hint agent: context never contains the killer or secret facts", () => {
  const { system, prompt } = hintContext(c, hintIn);
  const all = (system + prompt).toLowerCase();
  assert.ok(!all.includes("embezzl"));
  assert.ok(!all.includes("private truth"));
  assert.ok(!all.includes("culprit"));
});

test("hint agent: guard rejects naming the killer; fallback is used", async () => {
  assert.equal(checkHint("Marcus is the killer, rookie.", c), false);
  const bad = await getHint(c, hintIn, async () => "Marcus did it, obviously.");
  assert.equal(bad.source, "fallback");
  const good = await getHint(c, hintIn, async () => "Talk to the butler, rookie. Staff notice things.");
  assert.equal(good.source, "ai");
  const down = await getHint(c, hintIn, async () => { throw new Error("x"); });
  assert.equal(down.text, fallbackHint(c, hintIn));
});

test("reducer: hints cost 15, are limited to 2 per case", () => {
  let s = inGame();
  s = r(s, { type: "HINT_USED" });
  s = r(s, { type: "HINT_USED" });
  s = r(s, { type: "HINT_USED" });
  assert.equal(s.hintsLeft, 0);
  assert.equal(s.score, -30);
  s = r(s, { type: "HINT_REPLY", text: "Talk to the butler." });
  assert.deepEqual(s.hints, ["Talk to the butler."]);
});
