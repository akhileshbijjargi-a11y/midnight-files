// The single hard-coded sample case. Easier levels use fewer suspects
// (see buildCaseForLevel in lib/game/rules.ts), always keeping the culprit.

import type { Case } from "../types";

// Suspect order matters: lower levels take suspects from the front of the list.
export const SAMPLE_CASE: Omit<Case, "level" | "questionLimit"> = {
  id: "blackwood-manor",
  title: "Death at Blackwood Manor",
  victim: {
    name: "Lord Edmund Vale",
    description: "62, antiques collector and co-founder of Vale & Hale Trading.",
  },
  scene: "The study, Blackwood Manor — struck down with a bronze bookend.",
  time: "Found at 10:20 PM, death shortly after 10:00 PM",
  culpritId: "marcus",
  timeline: [
    { time: "8:00 PM", text: "Dinner. Edmund and Clara quarrel at the table." },
    { time: "9:30 PM", text: "The butler tidies the study. All is in order." },
    { time: "10:00 PM", text: "Time of death, according to the doctor." },
    { time: "10:20 PM", text: "Edmund is found in the study." },
  ],
  suspects: [
    {
      id: "marcus",
      name: "Marcus Hale",
      role: "Business partner",
      initials: "MH",
      answers: {
        whereabouts:
          "In the billiard room, playing alone. Practising my break. No witnesses, I'm afraid.",
        witnessed: "Nothing at all. I was absorbed in my game.",
        relationship:
          "Twenty years we built Vale & Hale together. We argued, but I'd never harm Edmund.",
        activity: "Billiards. Three frames. I lost to myself in the last one.",
        other: "I'd rather not say more without my solicitor.",
      },
    },
    {
      id: "tomas",
      name: "Tomas Reed",
      role: "Butler",
      initials: "TR",
      answers: {
        whereabouts:
          "The kitchen until ten, sir. Then I carried the brandy toward the study, heard shouting, and turned back.",
        witnessed:
          "After the body was found, I spotted a gold cufflink under the desk, monogrammed M.H. It was NOT there when I tidied at half past nine, sir.",
        relationship:
          "A fair master. Lately he fretted over the company ledger — he showed me. Forty thousand pounds, missing.",
        activity: "Polishing the silver, sir. As every night.",
        other: "I couldn't say, sir.",
      },
    },
    {
      id: "clara",
      name: "Clara Vale",
      role: "Wife of the victim",
      initials: "CV",
      answers: {
        whereabouts:
          "In the garden, taking the air. Edmund and I quarrelled at dinner.",
        witnessed:
          "Passing the east corridor near ten, I saw the billiard room was pitch dark. Yet Marcus swears he was playing in there.",
        relationship:
          "He's my husband. Was. We quarrelled; he'd grown cold and secretive.",
        activity:
          "Walking among the roses, rereading a letter I wrote to my sister, begging to stay with her.",
        other: "Please, I can't bear this.",
      },
    },
    {
      id: "iris",
      name: "Dr. Iris Wen",
      role: "Family physician",
      initials: "IW",
      answers: {
        whereabouts: "In the library, reading, from half past nine.",
        witnessed:
          "Around a quarter to ten I heard Edmund and Marcus shouting in the hall. Something about 'the books'.",
        relationship:
          "Twenty years his doctor. A heart condition, but strong as an ox.",
        activity: "Reading Dickens. Badly — I was distracted.",
        other: "I've told you all I know, Inspector.",
      },
    },
    {
      id: "nora",
      name: "Nora Finch",
      role: "Niece",
      initials: "NF",
      answers: {
        whereabouts: "Upstairs in my room, on the phone with my boyfriend.",
        witnessed:
          "I heard the study door slam around ten, then footsteps hurrying toward the east wing.",
        relationship:
          "Uncle Edmund paid my tuition. I adored him, even if he disliked my choices.",
        activity: "Arguing with Daniel about nothing. For hours.",
        other: "I don't know anything else!",
      },
    },
  ],
  clues: [
    {
      id: "cufflink",
      title: "Monogrammed cufflink",
      detail: "Gold, engraved M.H., found under the desk after the murder — not there at 9:30 PM.",
      foundFrom: { suspectId: "tomas", topic: "witnessed" },
      pointsTo: "marcus",
    },
    {
      id: "ledger",
      title: "Missing £40,000",
      detail: "The company ledger shows £40,000 gone. Edmund had discovered it.",
      foundFrom: { suspectId: "tomas", topic: "relationship" },
      pointsTo: "marcus",
    },
    {
      id: "dark-billiards",
      title: "Dark billiard room",
      detail: "Clara saw the billiard room in darkness at 10 PM, contradicting Marcus's alibi.",
      foundFrom: { suspectId: "clara", topic: "witnessed" },
      pointsTo: "marcus",
    },
    {
      id: "sister-letter",
      title: "Letter to Clara's sister",
      detail: "Clara planned to leave Edmund. Sad, but not proof of murder.",
      foundFrom: { suspectId: "clara", topic: "activity" },
    },
    {
      id: "argument",
      title: "Shouting in the hall",
      detail: "Dr. Wen heard Edmund and Marcus arguing about 'the books' at 9:45 PM. Suggestive only.",
      foundFrom: { suspectId: "iris", topic: "witnessed" },
    },
    {
      id: "phone-log",
      title: "Nora's phone log",
      detail: "Nora was on a call from 9:40 to 10:30 PM. A firm alibi.",
      foundFrom: { suspectId: "nora", topic: "whereabouts" },
    },
  ],
};
