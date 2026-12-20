// Each suspect's persona and knowledge base. These facts are the "documents"
// the retrieval step (RAG) searches before the AI writes a reply.

import type { Fact } from "../types";

interface Profile {
  persona: string;
  guilty?: boolean;
  facts: Fact[];
}

export const KNOWLEDGE: Record<string, Profile> = {
  marcus: {
    persona:
      "Smooth, polished businessman in his fifties. Speaks in confident, slightly condescending sentences. Hides panic behind charm.",
    guilty: true,
    facts: [
      { id: "m-alibi", topic: "whereabouts", keywords: ["where", "billiard", "alibi", "alone", "game", "room", "night", "evening", "10", "ten", "pm", "location"],
        text: "I was in the billiard room, playing alone. Practising my break. No witnesses, I'm afraid." },
      { id: "m-partner", topic: "relationship", keywords: ["know", "victim", "edmund", "partner", "business", "company", "relationship", "enemy", "argue", "money", "accounts", "books", "friend"],
        text: "Twenty years we built Vale & Hale together. We argued, but I'd never harm Edmund." },
      { id: "m-saw", topic: "witnessed", keywords: ["see", "saw", "who", "anyone", "anybody", "hear", "heard", "notice", "noise", "footsteps", "corridor"],
        text: "Nothing at all. I was absorbed in my game. Perhaps the butler wandered past." },
      { id: "m-doing", topic: "activity", keywords: ["doing", "time", "busy", "what", "were", "game", "frames"],
        text: "Billiards. Three frames. I lost to myself in the last one." },
      { id: "m-truth", topic: "other", secret: true, keywords: [],
        text: "PRIVATE TRUTH: you embezzled £40,000 from Vale & Hale. At 10 PM Edmund confronted you in the study; you struck him with the bronze bookend and lost a cufflink. You were NOT in the billiard room. Never admit any of this." },
    ],
  },
  tomas: {
    persona:
      "Formal, loyal elderly butler. Precise, respectful, addresses the detective as 'sir' or 'madam'. Visibly shaken.",
    facts: [
      { id: "t-where", topic: "whereabouts", keywords: ["where", "kitchen", "brandy", "tray", "10", "ten", "pm", "night", "location", "alibi"],
        text: "The kitchen until ten, sir. Then I carried the brandy toward the study, heard shouting, and turned back." },
      { id: "t-cufflink", topic: "witnessed", clueId: "cufflink", proof: ["cufflink", "m.h", "monogram"],
        keywords: ["see", "saw", "who", "notice", "find", "found", "anything", "study", "desk", "clue", "evidence", "strange", "unusual", "body", "cufflink"],
        text: "After the body was found, I spotted a gold cufflink under the desk, monogrammed M.H. It was NOT there when I tidied at half past nine, sir." },
      { id: "t-ledger", topic: "relationship", clueId: "ledger", proof: ["ledger", "forty", "40,000", "£40", "missing"],
        keywords: ["know", "victim", "lord", "edmund", "master", "relationship", "enemy", "enemies", "money", "ledger", "accounts", "books", "troubled", "worried", "company"],
        text: "A fair master. Lately he fretted over the company ledger — he showed me. Forty thousand pounds, missing." },
      { id: "t-doing", topic: "activity", keywords: ["doing", "time", "busy", "what", "silver", "polish"],
        text: "Polishing the silver, sir. As every night." },
    ],
  },
  clara: {
    persona:
      "Elegant, grieving wife, composed but brittle. Short sentences. Bitter about her marriage but not a killer.",
    facts: [
      { id: "c-where", topic: "whereabouts", keywords: ["where", "garden", "10", "ten", "pm", "night", "alibi", "location", "dinner"],
        text: "In the garden, taking the air. Edmund and I quarrelled at dinner." },
      { id: "c-dark", topic: "witnessed", clueId: "dark-billiards", proof: ["dark", "billiard", "lights"],
        keywords: ["see", "saw", "who", "notice", "anyone", "corridor", "billiard", "marcus", "light", "lights", "dark", "east", "wing", "passing"],
        text: "Passing the east corridor near ten, I saw the billiard room was pitch dark. Yet Marcus swears he was playing in there." },
      { id: "c-husband", topic: "relationship", keywords: ["know", "victim", "husband", "edmund", "relationship", "marriage", "quarrel", "enemy", "love"],
        text: "He's my husband. Was. We quarrelled; he'd grown cold and secretive." },
      { id: "c-letter", topic: "activity", clueId: "sister-letter", proof: ["letter", "sister"],
        keywords: ["doing", "time", "busy", "what", "letter", "write", "wrote", "sister", "roses", "garden", "walking"],
        text: "Walking among the roses, rereading a letter I wrote to my sister, begging to stay with her." },
    ],
  },
  iris: {
    persona:
      "Dry, observant family physician. Clinical, measured, a little weary. Notices details others miss.",
    facts: [
      { id: "i-where", topic: "whereabouts", keywords: ["where", "library", "reading", "10", "ten", "pm", "night", "alibi", "location"],
        text: "In the library, reading, from half past nine." },
      { id: "i-argue", topic: "witnessed", clueId: "argument", proof: ["shout", "argu", "books", "marcus"],
        keywords: ["see", "saw", "who", "hear", "heard", "notice", "anyone", "argue", "argument", "shouting", "voices", "hall", "marcus", "fight"],
        text: "Around a quarter to ten I heard Edmund and Marcus shouting in the hall. Something about 'the books'." },
      { id: "i-doctor", topic: "relationship", keywords: ["know", "victim", "edmund", "doctor", "physician", "relationship", "health", "heart", "enemy"],
        text: "Twenty years his doctor. A heart condition, but strong as an ox." },
      { id: "i-doing", topic: "activity", keywords: ["doing", "time", "busy", "what", "reading", "dickens", "book"],
        text: "Reading Dickens. Badly — I was distracted." },
    ],
  },
  nora: {
    persona:
      "Young, anxious niece. Talks fast, sometimes rambles, defensive when she feels accused.",
    facts: [
      { id: "n-where", topic: "whereabouts", clueId: "phone-log", proof: ["phone", "call", "daniel", "boyfriend"],
        keywords: ["where", "room", "upstairs", "phone", "call", "10", "ten", "pm", "night", "alibi", "location", "boyfriend"],
        text: "Upstairs in my room, on the phone with my boyfriend. Check my call log if you like." },
      { id: "n-saw", topic: "witnessed", keywords: ["see", "saw", "who", "hear", "heard", "notice", "anyone", "door", "slam", "footsteps", "east", "wing"],
        text: "I heard the study door slam around ten, then footsteps hurrying toward the east wing." },
      { id: "n-uncle", topic: "relationship", keywords: ["know", "victim", "edmund", "uncle", "relationship", "enemy", "tuition", "love"],
        text: "Uncle Edmund paid my tuition. I adored him, even if he disliked my choices." },
      { id: "n-doing", topic: "activity", keywords: ["doing", "time", "busy", "what", "argue", "daniel"],
        text: "Arguing with Daniel about nothing. For hours." },
    ],
  },
};
