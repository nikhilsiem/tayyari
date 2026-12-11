// Property check: the speech language verdict (lib/stt-language.ts sttVerdict) and the reply language rule for a
// recogniser that heard English (lib/language-detect.ts detectLanguage), run on the project's own functions.
//   node --no-warnings verify/stt-language.check.mjs
// Every detected label below (Whisper names and codes, Gnani codes, unknowns, none) against every sample text (each
// script the app speaks, Urdu script, Gujarati, Latin, empty). Exhaustive over that space; other labels are untested.
import { sttVerdict, hasArabicScript } from '../lib/stt-language.ts';
import { detectLanguage } from '../lib/language-detect.ts';

const APP = ['en-IN', 'hi-IN', 'ta-IN', 'te-IN', 'mr-IN', 'bn-IN', 'kn-IN'];
// The expected meaning of each label, written out here by hand (not taken from the code under test).
const OURS = {
  english: 'en-IN', English: 'en-IN', en: 'en-IN', 'en-IN': 'en-IN',
  hindi: 'hi-IN', Hindi: 'hi-IN', hi: 'hi-IN', 'hi-IN': 'hi-IN', nepali: 'hi-IN', ne: 'hi-IN', sanskrit: 'hi-IN', sa: 'hi-IN',
  tamil: 'ta-IN', ta: 'ta-IN', 'ta-IN': 'ta-IN', telugu: 'te-IN', te: 'te-IN', 'te-IN': 'te-IN',
  marathi: 'mr-IN', mr: 'mr-IN', 'mr-IN': 'mr-IN', bengali: 'bn-IN', bn: 'bn-IN', 'bn-IN': 'bn-IN', kannada: 'kn-IN', kn: 'kn-IN', 'kn-IN': 'kn-IN',
};
const URDU = ['urdu', 'Urdu', 'ur', 'ur-IN', 'ur-PK'];
const FOREIGN = ['tagalog', 'tatar', 'hawaiian', 'gujarati', 'gu-IN', 'punjabi', 'pa-IN', 'malayalam', 'ml-IN', 'french', 'arabic', 'or-IN'];
const NONE = [undefined, null, '', '  '];
const TEXTS = {
  hindi: 'न्यूटन का दूसरा नियम क्या है',
  urdu: 'نیوٹن کا دوسرا قانون کیا ہے',
  mixed: 'Robin Uthappa نے کیول اکتالیس',
  tamil: 'விசை என்ன',
  gujarati: 'બળ શું છે',
  latin: 'what is force',
  empty: '',
};

let cases = 0;
const fail = (msg, ctx) => {
  console.log('FAIL', msg, JSON.stringify(ctx));
  process.exit(1);
};

for (const d of [...Object.keys(OURS), ...URDU, ...FOREIGN, ...NONE]) {
  for (const [name, text] of Object.entries(TEXTS)) {
    cases++;
    const v = sttVerdict(d, text);
    const ctx = { d, name, v };
    if (!APP.includes(v.language)) fail('language is not one the app speaks', ctx);
    if (![null, 'hi-IN', 'en-IN'].includes(v.retry)) fail('retry is not Hindi, English or none', ctx);
    if (v.retry && v.language !== v.retry) fail('a retry must return the retry language', ctx);
    const arabic = hasArabicScript(text);
    if (arabic !== (name === 'urdu' || name === 'mixed')) fail('Arabic script test is wrong', ctx);
    let want;
    if (arabic || URDU.includes(d)) want = { language: 'hi-IN', retry: 'hi-IN' };
    else if (d in OURS) want = { language: OURS[d], retry: null };
    else if (FOREIGN.includes(d)) want = { language: 'en-IN', retry: 'en-IN' };
    else want = { language: 'en-IN', retry: null };
    if (v.language !== want.language || v.retry !== want.retry) fail('verdict differs from the rule', { ...ctx, want });
  }
}

// At most one retry: a forced retry that comes back in a script the app writes, labelled as forced, is kept.
for (const r of ['hi-IN', 'en-IN']) {
  const text = r === 'hi-IN' ? TEXTS.hindi : TEXTS.latin;
  for (const d of [r, r.slice(0, 2), undefined]) {
    cases++;
    if (sttVerdict(d, text).retry !== null) fail('a forced retry asks for another retry', { r, d });
  }
}

// Reply language: English heard (sttCode en-IN) in Latin words that are not Hinglish is English, whatever the picker;
// Hinglish stays Hindi for an English, Hindi or Marathi picker; an Indic script always wins.
const HINGLISH = 'force ka matlab kya hai';
for (const picker of APP) {
  for (const stt of ['en-IN', undefined]) {
    cases += 3;
    const plain = detectLanguage(TEXTS.latin, picker, stt);
    if (stt === 'en-IN' && plain !== 'en-IN') fail('English heard but not answered in English', { picker, stt, plain });
    if (stt === undefined && plain !== picker) fail('typed Latin text left the picker', { picker, plain });
    const hl = detectLanguage(HINGLISH, picker, stt);
    const hlWant = ['en-IN', 'hi-IN', 'mr-IN'].includes(picker) ? 'hi-IN' : stt === 'en-IN' ? 'en-IN' : picker;
    if (hl !== hlWant) fail('Hinglish rule', { picker, stt, hl, hlWant });
    if (detectLanguage(TEXTS.tamil, picker, stt) !== 'ta-IN') fail('script did not win', { picker, stt });
  }
}

console.log(`ok: ${cases} cases, every verdict follows the rule`);
