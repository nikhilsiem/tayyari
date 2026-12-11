// Property check: the speech language verdict (lib/stt-language.ts sttVerdict) and the reply language rule for a
// recogniser that heard English (lib/language-detect.ts detectLanguage), run on the project's own functions.
//   node --no-warnings verify/stt-language.check.mjs
// Every detected label below (Whisper names and codes, Gnani codes, unknowns, none) against every sample text (each
// script the app speaks, Urdu script, Gujarati, Latin, empty). Exhaustive over that space; other labels are untested.
// The TypeScript sources import each other without extensions, so load them through jiti (a dependency already).
import { createJiti } from 'jiti';
const jiti = createJiti(import.meta.url);
const { sttVerdict, hasArabicScript, looksGujarati, looksEnglish } = await jiti.import('../lib/stt-language.ts');
const { detectLanguage } = await jiti.import('../lib/language-detect.ts');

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
  gurmukhi: 'ਉਪ ਸਭਿਆਚਾਰ ਦੇ ਮੈਂਬਰ',
  bengali: 'বল কী',
  telugu: 'బలం అంటే ఏమిటి',
  kannada: 'ಬಲ ಎಂದರೇನು',
  // Boundaries of the stray-letter rule: one other letter in ten (fits), one Greek letter with three Tamil letters
  // (fits Tamil), one with two (does not).
  tenth: 'abcdefghi\u0A09',
  tamil3: '\u0B95\u0B9A\u0B9F \u03B1',
  tamil2: '\u0B95\u0B9A \u03B1',
  latin: 'what is force',
  empty: '',
  // One stray Arabic letter in English or Tamil text (a Whisper glitch): not Hindi heard as Urdu.
  strayLatin: 'what is force \u0627',
  strayTamil: 'விசை என்ன \u0627',
  // Gujarati written in Hindi letters (both recognisers label it Hindi).
  gujDev: 'तमे प्रवाह मां थी बाहर आओ पछी 75 रूप',
  // Hindi that shares single words with Gujarati (मां, थी) but not two Gujarati-only words.
  hindiShared: 'मां घर पर थी और पछी',
  // Exactly half the letters Arabic: counts as mostly Arabic.
  halfArabic: 'abcd \u0627\u0628\u062C\u062F',
};

// Which languages each text may be marked with, written out by hand: its own script's languages, and every language
// for Latin text (English words are mixed into every language). A stray letter of another script is allowed.
const ALL = APP;
const DEVA = ['hi-IN', 'mr-IN'];
const FITS = {
  hindi: DEVA, gujDev: DEVA, hindiShared: DEVA,
  tamil: ['ta-IN'], strayTamil: ['ta-IN'],
  gujarati: [], gurmukhi: [],
  bengali: ['bn-IN'], telugu: ['te-IN'], kannada: ['kn-IN'],
  tenth: ALL, tamil3: ['ta-IN'], tamil2: [],
  latin: ALL, strayLatin: ALL, empty: ALL,
  urdu: [], mixed: [], halfArabic: [],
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
    if (arabic !== ['urdu', 'mixed', 'strayLatin', 'strayTamil', 'halfArabic'].includes(name)) fail('Arabic script test is wrong', ctx);
    const mostlyArabic = name === 'urdu' || name === 'mixed' || name === 'halfArabic';
    const label = NONE.includes(d) ? null : URDU.includes(d) ? 'urdu' : d in OURS ? OURS[d] : 'foreign';
    let want;
    if (arabic && (label === null || label === 'hi-IN' || label === 'urdu' || mostlyArabic)) want = { language: 'hi-IN', retry: 'hi-IN' };
    else if (label === 'urdu') want = { language: 'hi-IN', retry: 'hi-IN' };
    else if (label === 'hi-IN' && name === 'gujDev') want = { language: 'en-IN', retry: 'en-IN' };
    else if (label === 'foreign') want = { language: 'en-IN', retry: 'en-IN' };
    else {
      // The text must be in the script of its language (Latin is allowed everywhere); no label means English.
      const lang = label ?? 'en-IN';
      want = FITS[name].includes(lang) ? { language: lang, retry: null } : { language: 'en-IN', retry: 'en-IN' };
    }
    if (v.language !== want.language || v.retry !== want.retry) fail('verdict differs from the rule', { ...ctx, want });
  }
}

if (!looksGujarati(TEXTS.gujDev) || looksGujarati(TEXTS.hindiShared) || looksGujarati(TEXTS.hindi)) fail('Gujarati word test is wrong', {});
cases++;

// English, or romanised Gujarati or Punjabi (written out by hand): only real English reads as English; short text is
// not judged.
for (const [text, want] of [
  ['It is not difficult to do so if you come out of the air', true],
  ["Upasabhyacharya's members often give a special and symbolic expression of their friendship", true],
  ['Tame pravahmathi bahar aavo, pachi pachaatarvu e samanyarite hoy', false],
  ['up sabhyachar de member aksar shali di ik khas ate sanketk varto raahi apni', false],
  ['force ka matlab kya hai to me do is the', false],
  ['what is force', true],
  ['tame bahar aavo', true],
  ['tame bahar aavo pachi', false],
  ['tame bahar aavo pachi e samanyarite hoy tena kartta and', true],
  ['tame bahar aavo pachi e samanyarite hoy tena kartta vadhare and', false],
  ['', true],
]) {
  cases++;
  if (looksEnglish(text) !== want) fail('English test is wrong', { text, want });
}

// At most one retry: a forced retry that comes back in a script the app writes, labelled as forced, is kept.
for (const r of ['hi-IN', 'en-IN']) {
  const text = r === 'hi-IN' ? TEXTS.hindi : TEXTS.latin;
  for (const d of [r, r.slice(0, 2), ...(r === 'en-IN' ? [undefined] : [])]) {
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
