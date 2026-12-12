import {createEmptyCard, fsrs, Rating, State} from "./vendor/ts-fsrs-5.2.3.mjs";

const scheduler = fsrs({
  request_retention: .9,
  learning_steps: ["10m"],
  relearning_steps: ["10m"],
  enable_fuzz: false
});

// Keep all FSRS card fields in a compact, stable order for browser storage.
const cardFields = [
  "due", "last_review", "stability", "difficulty", "elapsed_days",
  "scheduled_days", "learning_steps", "reps", "lapses", "state"
];

export function reviewMark(record) {
  return typeof record === "number" ? record : record?.mark;
}

function unpackCard(record) {
  return Object.fromEntries(cardFields.map((field, index) => [field, record.card[index]]));
}

export function scheduleAnswer(record, mark, now) {
  const card = record?.card ? unpackCard(record) : createEmptyCard(now);
  const grade = mark === 2 ? Rating.Good : Rating.Again;
  const updated = scheduler.next(card, now, grade).card;
  const compact = cardFields.map((field) => updated[field] instanceof Date ? updated[field].getTime() : updated[field]);
  return {mark, card: compact};
}

export function dueTime(record) {
  const time = record?.card?.[0];
  if (Number.isFinite(time)) return time;
  return reviewMark(record) === 1 || reviewMark(record) === 2 ? 0 : Infinity;
}

export function isShortStep(record) {
  const state = record?.card?.[cardFields.indexOf("state")];
  return state === State.Learning || state === State.Relearning;
}

export function recallProbability(record, now) {
  if (!record?.card || isShortStep(record)) return undefined;
  return scheduler.get_retrievability(unpackCard(record), now, false);
}

export function reviewStats(records, now = new Date()) {
  let known = 0;
  let missed = 0;
  let due = 0;
  let nextDue = Infinity;
  for (const record of Object.values(records)) {
    const mark = reviewMark(record);
    if (mark === 2) known++;
    if (mark === 1) missed++;
    const time = dueTime(record);
    if (time <= now.getTime()) due++;
    else nextDue = Math.min(nextDue, time);
  }
  return {known, missed, due, nextDue};
}

export function dueQueue(words, records, now = new Date()) {
  return words.flatMap((entry) => {
    const record = Object.hasOwn(records, entry[0]) ? records[entry[0]] : undefined;
    const due = dueTime(record);
    if (due > now.getTime()) return [];
    // Due learning steps use their scheduled times. Longer-term cards use recall probability.
    const tier = record.card ? (isShortStep(record) ? 0 : 1) : (reviewMark(record) === 1 ? 0 : 2);
    return [{entry, tier, due, probability: recallProbability(record, now) ?? 0}];
  }).sort((a, b) => a.tier - b.tier || a.probability - b.probability || a.due - b.due)
    .map(({entry}) => entry);
}
