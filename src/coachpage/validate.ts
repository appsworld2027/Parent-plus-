// W3.0 (8.12, 16.09; MODULE-CONTRACTS 5.2): one validator for every public coach-page field. Client mirror of the server check
// coach_private.public_text_error (supabase/candidates/202612141826_coach_page_snapshot_b.sql). The two follow the same steps in the same
// order; tests/v4plus/coachpage-parity-db.test.ts runs the same corpora through both (fixed rows, the prototype's full lists, every
// decimal-digit script, 400 generated mixes). The server decides; this mirror only shows the coach the same field error earlier.
// Pattern-based: what it does NOT catch is listed in the PR's residual risk (W3 moderation follow-up).
import { CONFUSABLES_PACKED, DIGIT_ZEROS, STRIP_RANGES } from './unicodeData';

export type PublicTextKind = 'contact' | 'address' | 'claim' | 'child';
export type PublicTextError = { kind: PublicTextKind; message: string };
export const PUBLIC_TEXT_MESSAGES: Record<PublicTextKind, string> = {
  contact: 'No phone numbers, emails, handles or links. Parents reach you through the page’s “Express interest” button.',
  address: 'Keep it to your area or city: no house or flat number, street, road, landmark or PIN code.',
  claim: 'Keep it about your teaching: no ratings, rankings, toppers, counts of students or parents, discounts, special offers, free trials or guarantees.',
  child: 'Do not name children on anything parents or the public see.',
};
const err = (kind: PublicTextKind): PublicTextError => ({ kind, message: PUBLIC_TEXT_MESSAGES[kind] });

// 1. Fold (same steps as coach_private.fold_text): odd spaces → space; NFKD; every Default_Ignorable_Code_Point and every Mark removed
//    (STRIP_RANGES, generated); NFKC; a small supplement of lookalikes UTS #39 does not map to Latin (IPA, small capitals); every
//    non-ASCII decimal digit → 0-9 (DIGIT_ZEROS, generated). Data: src/coachpage/unicodeData.ts (the server holds the same tables).
const ODD_SPACES = /[   -   　]/g;
const range = (a: number, b: number) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`;
const STRIP = new RegExp(`[${STRIP_RANGES.map(([a, b]) => range(a, b)).join('')}]`, 'gu');
const strip = (s: string) => s.normalize('NFKD').replace(STRIP, '');
// Supplement: lookalikes that UTS #39 leaves out or maps to a non-Latin letter. Must equal the translate() pair in fold_text and conf_round.
export const CONFUSABLES_FROM = 'аеорсухіјкмнтвѕԁһӏԛԝАЕОРСУХІКМНТВЅοαειικνρτυΑΒΕΙΚΜΝΟΡΤΧɑɐıɩɡʏʙᴄᴅᴇɪᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡᴢᴀĸ';
export const CONFUSABLES_TO = 'aeopcyxijkmhtbsdhlqwAEOPCYXIKMHTBSoaeiikvptuABEIKMNOPTXaaiigybcdeiklmnoprstuvwzak';
const SUPPLEMENT = new Map([...CONFUSABLES_FROM].map((c, i) => [c, CONFUSABLES_TO[i]]));
const supplement = (s: string) => { let o = ''; for (const ch of s) o += SUPPLEMENT.get(ch) ?? ch; return o; };
const digitValue = (c: number) => { for (const z of DIGIT_ZEROS) if (c >= z && c <= z + 9) return String(c - z); return null; };
export function foldText(text: string): string {
  const t = supplement(strip(String(text ?? '').replace(ODD_SPACES, ' ')).normalize('NFKC'));
  let out = ''; for (const ch of t) out += digitValue(ch.codePointAt(0)!) ?? ch; return out;
}
// UTS #39 skeleton for name matching (coach_private.name_key): map confusables, supplement, NFKD, strip; twice, lower-casing between.
let CONF: Map<string, string> | null = null;
const confusables = () => CONF ??= new Map(CONFUSABLES_PACKED.split(';').map(r => { const [s, t] = r.split(':'); return [String.fromCodePoint(parseInt(s, 16)), t.split(' ').map(h => String.fromCodePoint(parseInt(h, 16))).join('')]; }));
const confRound = (s: string) => { const m = confusables(); let o = ''; for (const ch of s) o += m.get(ch) ?? ch; return strip(supplement(o)); };
export const nameKey = (text: string) => confRound(confRound(foldText(text)).toLowerCase()).toLowerCase();

// 2. Normalise for contact, claim and address checks (same steps as coach_private.normalise_public_text).
const NUMBER_WORDS: [string, string][] = [['zero', '0'], ['oh', '0'], ['one', '1'], ['two', '2'], ['three', '3'], ['four', '4'], ['five', '5'], ['six', '6'], ['seven', '7'], ['eight', '8'], ['nine', '9'],
  ['shunya', '0'], ['ek', '1'], ['teen', '3'], ['char', '4'], ['paanch', '5'], ['chhe', '6'], ['saat', '7'], ['aath', '8'], ['nau', '9'],
  ['zeero', '0'], ['won', '1'], ['tu', '2'], ['too', '2'], ['fore', '4'], ['fiv', '5'], ['siks', '6'], ['sevn', '7'], ['sevan', '7'], ['ate', '8'], ['nein', '9'], ['nain', '9']];
const WORD_SET = new Set(NUMBER_WORDS.map(w => w[0]));
export function normalisePublicText(low: string): string {
  let n = ` ${low} `;
  // Letters standing in for digits inside a digit token (9845O12345, 43S1O): o→0, s→5, i/l→1, only when the token has 3+ digits.
  n = n.replace(/(?<![a-z0-9])[0-9osil]*[0-9][0-9osil]*(?![a-z0-9])/g, m => ((m.match(/[0-9]/g) ?? []).length >= 3 ? m.replace(/o/g, '0').replace(/s/g, '5').replace(/[il]/g, '1') : m));
  n = n.replace(/\s*(\[at\]|\(at\)|\{at\})\s*/g, '@').replace(/\s*(\[dot\]|\(dot\)|\{dot\})\s*/g, '.').replace(/([a-z0-9._-]+)\s+at\s+([a-z0-9-]+)\s+dot\s+([a-z]{2,})/g, '$1@$2.$3');
  n = n.replace(/([a-z])([0-9])/g, '$1 $2').replace(/([0-9])([a-z])/g, '$1 $2');
  for (const [w, d] of NUMBER_WORDS) { n = n.replace(new RegExp(`\\bdouble\\s+${w}\\b`, 'g'), d + d).replace(new RegExp(`\\btriple\\s+${w}\\b`, 'g'), d + d + d); }
  n = n.replace(/\bdouble\s+([0-9])\b/g, '$1$1').replace(/\btriple\s+([0-9])\b/g, '$1$1$1');
  for (const [w, d] of NUMBER_WORDS) if (w !== 'oh') n = n.replace(new RegExp(`\\b${w}\\b`, 'g'), d);
  return n;
}
// Longest run of number words; a run that just counts up (one two three …) is not a phone number.
const WORD_VALUE = new Map(NUMBER_WORDS.map(([w, d]) => [w, Number(d)]));
function numberWordRun(low: string) {
  let run: (number | null)[] = [], best = 0;
  const flush = () => { if (!run.every((v, i) => i === 0 || (v !== null && run[i - 1] !== null && v === (run[i - 1] as number) + 1))) best = Math.max(best, run.length); run = []; };
  for (const w of low.split(/[^a-z]+/)) { if (WORD_SET.has(w)) run.push(WORD_VALUE.get(w)!); else if (w === 'double' || w === 'triple') run.push(null); else flush(); }
  flush(); return best;
}
const digitRuns = (n: string) => (n.match(/[0-9]+(?:[\s.()/+,-]+[0-9]+)*/g) ?? []).map(m => m.split(/[^0-9]+/).filter(Boolean));
const isMobile = (d: string) => /^(91|0)?[6-9][0-9]{9}$/.test(d);
// V4 scenario N3: nine digits in groups is not a phone number; ten or more is, unless every group is a 3-4 digit price or year.
const phoneLike = (n: string) => digitRuns(n).some(g => { const j = g.join(''); return isMobile(j) || (j.length >= 10 && !(g.length > 1 && g.every(x => x.length >= 3 && x.length <= 4))); });

const CONTACT: RegExp[] = [/@/, /\b(ig|insta|instagram|fb|facebook|youtube|yt|telegram|telegrm|whatsapp|whats app|whatsap|watsapp|snapchat|gmail|yahoo|outlook|hotmail|rediff|rediffmail|zoho|proton|protonmail|icloud|the gram)\b/,
  /\b(on|via)\s+signal\b|\bsignal\s+(app|me|id)\b/, /\bdiscord\b(?!-)/, /\bsnap\s+\S*[_.0-9]/, /\b[a-z]+_[a-z0-9]/, /www\.|https?:|\b(wa|t)\.me\b|\.(com|in|org|net|co|io|me)\b/, /\b[a-z]\s+[a-z]\s+[a-z]\s+[a-z]\b/, /\bdot\s+(com|in|org|net|co|io|me)\b/];
// Must equal the count alternative in coach_private.public_text_error (supabase/candidates/202612141828_count_claims.sql).
export const COUNT_CLAIM = '(?<!\\b(to|of|upto|max|maximum|under|below|no more than|not more than|fewer than|less than|at most)\\s+)(?<![-–/]\\s*)\\b[0-9][0-9,]*\\s+(students|parents|families|kids|children|learners)\\b(?!\\s+(per|each|in each|(in )?(a|one) (batch|class|group|session)))';
// L5b claim gaps (P137, L9): "best in <place>" (not "do your best in class"), awards, "leading"/"renowned" teacher.
// Must equal the praise alternatives in coach_private.public_text_error (supabase/candidates/202612141828_count_claims.sql).
export const PRAISE_CLAIMS = ['(?<!\\b(do|does|did|doing|try|tries|trying|give|gives|giving)\\s+(your|their|our|my|his|her|its)\\s+)\\bbest in\\b', '\\baward[- ]?winning\\b',
  '\\b(leading|renowned|reputed|famous|premier|acclaimed)\\s+(\\w+\\s+)?(coach|coaches|teacher|teachers|tutor|tutors|academy|trainer|trainers|institute|class|classes|school)\\b'];
const CLAIM = new RegExp(['\\b(number|no\\.?)\\s*1\\b', '#\\s*1\\b', '\\b[0-9]+\\s*-?\\s*stars?\\b', '\\bstar[- ]rated\\b', '\\b(top|highly|best|well|five|four|5|4|4\\.[0-9])[- ]rated\\b', '\\brated\\s+([0-9]|number|no\\.?)', '\\bratings?\\b', '[★⭐]', '\\btoppers?\\b',
  '\\bmost (popular|loved|trusted|preferred)\\b', '\\branked\\b', '\\bguarantee[ds]?\\b', '\\bpercent off\\b', '%\\s*off\\b', '\\b[0-9]+\\s*%\\s*(results?|success|pass)\\b', '\\bdiscounts?\\b', '\\bfree\\s+(trial|trials|demo|demos|class|classes|session|sessions|lesson|lessons)\\b',
  '\\b(special|festive|limited|launch|diwali|exclusive|early[- ]bird|best)\\s+offers?\\b', '\\boffers?\\s+(valid|ends|till|until)\\b', '\\blimited\\s+(seats|slots|period|time|batch|batches|offer)\\b',
  '\\benrol+(ment)?\\s+now\\b', '\\bjoin now\\b', '\\bbook now\\b', '\\bhurry\\b', '\\bin-demand\\b', '\\bhigh demand\\b', '\\bmarketing\\b', '\\bfunnel\\b', '\\bstudents love\\b', '\\btrusted by\\b',
  '\\b[0-9][0-9,]*\\s*\\+\\s*(happy |satisfied )?(students|parents|families|kids|children|learners)\\b', '\\b[0-9][0-9,]*\\s+(happy|satisfied|trusted)\\s+(students|parents|families|kids|children|learners)\\b',
  // L5b (W3.1): a bare count of learners or parents ("25 students", "five kids"); group sizes and age ranges ("up to 6 children", "4 to 7 kids", "6 children per batch") pass.
  COUNT_CLAIM, ...PRAISE_CLAIMS,
  '\\b(taught|trained|coached|mentored)\\s+(over\\s+|more than\\s+|about\\s+)?[0-9]', '\\bonly\\s+[0-9]+\\s+(seats?|slots?|places?|spots?)\\b', '\\b(seats?|slots?|spots?)\\s+left\\b',
  '\\b(best|top)\\s+(\\w+\\s+)?(coach|teacher|tutor|academy|trainer|institute)\\b', '\\b(best|top)\\s+(class|classes)\\b', '\\bfavou?rites?\\b', '\\b(first|top|number one|no\\.? 1)\\s+choice\\b', '\\bcertified\\b'].join('|'));
const PLACES = 'mall|temple|mandir|school|station|metro|market|park|church|masjid|mosque|gurudwara|road|chowk|circle|signal|hospital|clinic|bank|atm|college|lake|gate|tower|complex|bus stop|bus stand|petrol pump|cafe|restaurant|hotel|dhaba|shop|store|stores|sweets|bakery|medical|chemist|pharmacy|showroom|building|apartments?|theatre|cinema|hall|tree|statue|ground|garden|bridge|flyover|junction|post office|water tank|gym|salon|office';
const ADDRESS: RegExp[] = [new RegExp(`\\b(near|behind|beside|besides|opposite|opp\\.?|next to|close to|in front of|above|below|across from)\\s+((the|a|an)\\s+)?(\\S+\\s+){0,3}(${PLACES})\\b`),
  /\b[a-z]+\s+(ke|ki)\s+(paas|samne|saamne|peeche|pichhe|bagal)\b/, /\b([0-9]{2,}\s*\/\s*[0-9]+|[0-9]+\s*\/\s*[0-9]{2,})\b/, /#\s*[0-9]+/, /\b[a-z]-[0-9]{1,4}\b/,
  /\b[0-9]+\s*(st|nd|rd|th)?\s*,?\s*(cross|main|road|street|lane|layout|sector|block|floor|stage)\b/,
  /\b(sector|sec|block|blk|floor|flat|house|plot|door|apt|apartment|gali|street|cross|main|road|wing|no\.)\s*(no\.?\s*)?[#:]?\s*[0-9]+[a-z]?\b/, /(?<!swim )(?<!swimming )(?<!bowling )\blane\s*(no\.?\s*)?[0-9]+[a-z]?\b/,
  /\b(blk|block|sector|sec|wing)\s+[a-z]\b/, /\b[0-9]+[a-z]?,?\s+([^\s0-9,]+\s+){0,3}(roads?|rd|streets?|st|lanes?|avenues?|marg)\b/,
  /(^|[^0-9])[1-9][0-9]{5}([^0-9]|$)/, /\b[1-9][0-9]{2}[\s-]0[0-9]{2}\b/];
// A capitalised name before a place word (Park Road, Sunrise Apartments); case-sensitive, on the folded text, so "and cross-training" passes.
const NAMED_PLACE = /\b(?!(?:Main|The|Our|My|This|That|Every|Each|One|Old|New|Swim|Swimming|Bowling)\s)[A-Z][A-Za-z.]*\s+([Rr]oad|[Rr]d|[Cc]ross|[Ss]treet|[Ll]ane|[Ll]ayout|[Aa]partments?|[Tt]owers?|[Ss]ociety|[Hh]eights|[Rr]esidency|[Ee]nclave)\b/;

// 3. Children: name parts of 2+ characters (V4 CP-05: a two-letter first name is caught; D-V4P-L5-05 superseded), whole word, optional possessive "s"; dotted or spaced single letters joined.
// Word boundaries use ONE explicit separator list (same code points in the SQL), not the engine's letter classes: Postgres counts the
// Devanagari virama as punctuation and JavaScript counts it as a mark, so "letter" would differ between the two sides.
export const SEPARATOR_RANGES: [number, number][] = [[0x09, 0x0d], [0x20, 0x40], [0x5b, 0x60], [0x7b, 0x7e], [0xa0, 0xbf], [0x964, 0x965], [0x2000, 0x206f], [0x20a0, 0x20cf], [0x2100, 0x214f], [0x2190, 0x2bff], [0x3000, 0x303f], [0x1f000, 0x1faff]];
const SEP = SEPARATOR_RANGES.map(([a, b]) => `\\u{${a.toString(16)}}-\\u{${b.toString(16)}}`).join('');
const SPLIT = new RegExp(`[${SEP}]+`, 'u');
// Memoised on the roster's CONTENT (P148 perf fix): the same names always give the same tokens, so a repeat call copies the
// cached list instead of re-normalising every name (~3.6 ms for 400 names). Each caller gets its own copy (callers may sort it).
const TOKEN_CACHE = new Map<string, readonly string[]>();
export function learnerTokens(roster: string[]): string[] {
  const names = (roster ?? []).map(name => String(name ?? '')), key = JSON.stringify(names); // unambiguous: no two different rosters share a key (QA)
  const hit = TOKEN_CACHE.get(key); if (hit) return [...hit];
  const out = new Set<string>(); for (const name of names) for (const part of nameKey(name).split(SPLIT)) if ([...part].length >= 2) out.add(part);
  const tokens = Object.freeze([...out]);
  if (TOKEN_CACHE.size >= 32) TOKEN_CACHE.delete(TOKEN_CACHE.keys().next().value as string);
  TOKEN_CACHE.set(key, tokens); return [...tokens];
}
const SINGLES = new RegExp(`(?<![^${SEP}])[^${SEP}](?:[-._\u00b7\\s]+[^${SEP}](?![^${SEP}])){2,}`, 'gu');
export const joinSingleLetters = (key: string) => key.replace(SINGLES, m => m.replace(/[-._\u00b7\s]+/g, ''));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const namesLearner = (text: string, tokens: string[]) => { const key = nameKey(text), texts = [key, joinSingleLetters(key)];
  return tokens.some(tok => { const re = new RegExp(`(^|[${SEP}])${escape(tok)}s?($|[${SEP}])`, 'u'); return texts.some(t => re.test(t)); }); };

export function validatePublic(text: string, ctx: { learnerTokens: string[]; coachIdentity: string }): PublicTextError | null {
  const fold = foldText(text); if (!fold.trim()) return null;
  const low = fold.toLowerCase(), n = normalisePublicText(low);
  if (/[0-9]{10,}/.test(n) || phoneLike(n) || numberWordRun(low) >= 6 || CONTACT.some(re => re.test(n))) return err('contact');
  if (CLAIM.test(n)) return err('claim');
  if (ADDRESS.some(re => re.test(n)) || NAMED_PLACE.test(fold)) return err('address');
  if (namesLearner(text, ctx.learnerTokens)) return err('child');
  return null;
}

// 4. Whole page: a mobile number cut across two fields (98765 in one, 43210 in another). Returns the fields to mark.
export function crossFieldContact(values: Record<string, string>): string[] {
  const runs = Object.entries(values).flatMap(([field, v]) => digitRuns(normalisePublicText(foldText(v).toLowerCase())).map(g => ({ field, d: g.join('') }))).filter(r => r.d.length >= 3 && r.d.length <= 7);
  const hit = new Set<string>();
  for (const a of runs) for (const b of runs) if (a.field !== b.field && isMobile(a.d + b.d)) { hit.add(a.field); hit.add(b.field); }
  return [...hit].sort();
}
