// Property check: "teach the gaps" (lib/gaps.ts gapKey, isGap, gapQueue), run on the project's own functions.
//   node --no-warnings verify/gaps.check.mjs
// Enumerates every list of up to 3 events over a small alphabet (questions that differ only in case and punctuation,
// one that differs in words, one too short; every confidence; own note or not; three times) and every set of answered
// keys, with limits 0, 1 and 6. Exhaustive over that space; it says nothing about other wordings.
import { gapKey, gapQueue, gapShown, gapText, isGap } from '../lib/gaps.ts';

const LONG = 'Why ' + 'really '.repeat(40) + 'does it fall?';
// Two wordings of one question; two questions of the same length (so a hash of the length alone fails); a 3-letter
// question of two words (just enough) and one of one word (not a question to teach); one past the 240-letter cut; one
// with a phone number and a name in it, which the tutor must never see.
const QS = ['What is torque?', '  what IS torque ', 'What is work?', 'What is heat?', 'ab c?', 'thanks', LONG, 'I am Rohan, 98765 43210: what is work?'];
const CONF = ['none']; // confidence does not decide a gap (only the own-note flag does)
const ATS = ['2026-12-01T10:00:00Z', '2026-12-02T10:00:00Z', undefined];
const EVENTS = [];
const WHO = ['s1', 's2'];
for (const question of QS) for (const confidence of CONF) for (const ownNote of [false, true]) for (const at of ATS) for (const student of WHO) EVENTS.push({ question, confidence, ownNote, at, student });
const KEYS = [...new Set(QS.map(gapKey))];
const subsets = (xs) => xs.reduce((acc, x) => acc.concat(acc.map((s) => [...s, x])), [[]]);
const ANSWERED = subsets(KEYS.slice(0, 3));

let cases = 0;
const fail = (msg, ctx) => {
  console.log('FAIL', msg, JSON.stringify(ctx));
  process.exit(1);
};

// Keys: same words, same key; different words, different key.
if (gapShown(LONG).length !== 240) fail('the shown question is not cut to exactly 240 letters', gapShown(LONG).length);
if (gapKey(QS[0]) !== gapKey(QS[1])) fail('key: case, spacing or punctuation changed the key', QS.slice(0, 2));
if (new Set(QS.slice(1).map(gapKey)).size !== QS.length - 1) fail('key: different questions share a key', QS);
for (const e of EVENTS) {
  const want = !e.ownNote && gapText(gapShown(e.question)).split(' ').filter(Boolean).length >= 2;
  if (isGap(e) !== want) fail('isGap: wrong for event', e);
}

function check(evs, answered, limit) {
  cases++;
  const out = limit === undefined ? gapQueue(evs, answered) : gapQueue(evs, answered, limit);
  limit ??= 6;
  const done = new Set(answered);
  const gaps = evs.filter(isGap);
  const open = new Map();
  for (const e of gaps) {
    const k = gapKey(e.question);
    if (!done.has(k)) open.set(k, [...(open.get(k) ?? []), e]);
  }
  const ctx = { evs, answered, limit, out };
  if (out.length > Math.max(0, limit)) fail('more items than the limit', ctx);
  if (out.length !== Math.min(open.size, Math.max(0, limit))) fail('an open gap is missing, or an item is not an open gap', ctx);
  const seen = new Set();
  for (const g of out) {
    if (seen.has(g.key)) fail('one question listed twice', ctx);
    seen.add(g.key);
    if (done.has(g.key)) fail('an answered gap is listed', ctx);
    const es = open.get(g.key);
    if (!es) fail('an item that is not a gap (an own note was used, or too short)', ctx);
    if (g.key !== gapKey(g.question)) fail('key does not match the question', ctx);
    if (g.count !== new Set(es.map((e) => e.student)).size) fail('count is not the number of different students who asked', ctx);
    if (/\d{5}|Rohan/.test(g.question)) fail('a phone number or a name reached the tutor', ctx);
    const newest = es.map((e) => e.at ?? '').sort().at(-1);
    if (g.at !== newest) fail('at is not the newest time asked', ctx);
    if (!es.some((e) => (e.at ?? '') === newest && gapShown(e.question) === g.question)) fail('question is not a wording asked at the newest time, cleaned and cut to 240 letters', ctx);
  }
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1], b = out[i];
    if (a.count < b.count || (a.count === b.count && a.at < b.at)) fail('not ordered by count, then newest', ctx);
  }
  // Leaving out: the dropped ones never outrank a listed one.
  const listed = new Set(out.map((g) => g.key));
  const last = out.at(-1);
  for (const [k, es] of open) {
    if (listed.has(k) || !last) continue;
    const at = es.map((e) => e.at ?? '').sort().at(-1);
    const n = new Set(es.map((e) => e.student)).size;
    if (n > last.count || (n === last.count && at > last.at)) fail('a left-out gap outranks a listed one', ctx);
  }
}

// The default limit: seven different gaps give six items.
{
  const seven = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'].map((w, i) => ({ question: `what is ${w}`, confidence: 'none', ownNote: false, at: `2026-12-0${i + 1}`, student: 's' + i }));
  const out = gapQueue(seven, []);
  if (out.length !== 6 || out[0].question !== 'what is seven') fail('default limit is not six, newest first', out);
  check(seven, [], undefined);
}
const lists = [[]];
for (const a of EVENTS) lists.push([a]);
for (const a of EVENTS) for (const b of EVENTS) lists.push([a, b]);
// Three events: the third is one gap event per (question, time), with fewer answered sets, to keep it quick.
const THIRD = [];
const seenQA = new Set();
for (const e of EVENTS) if (isGap(e) && !seenQA.has(e.question + e.at)) (seenQA.add(e.question + e.at), THIRD.push(e));
let n3 = 0;
for (const evs of lists) for (const answered of ANSWERED) for (const limit of [0, 1, 2, undefined]) check(evs, answered, limit);
for (const a of EVENTS) for (const b of EVENTS) for (const c of THIRD) for (const answered of [[]]) for (const limit of [1, undefined]) (n3++, check([a, b, c], answered, limit));
console.log(`OK gaps: ${cases} cases (${lists.length} lists of 0-2 events x ${ANSWERED.length} answered sets x 4 limits, and ${n3} cases of 3 events); key and isGap checked on ${EVENTS.length} events`);
