// One look at what an AI wrote about a class: only a line whose passage holds what it says, about the child it is about, comes through (docs/product/class-listener/CONTRACT.md, decisions 6 to 8).
// The server uses it on the answer, the phone uses it again. Everything here is read in labels ("Child A"); names are put back afterwards, on the phone. No service and no address stands here.
import { disguise, soundsLike } from '../review/names.ts';
import { around, onlyWith, standing } from '../review/doer.ts';
import { cleanLine, forbidden, list, numbersSaid, safetyOf } from '../review/safe.ts';
import { CLASS, CLASS_PARTS, type ClassDropped, type ClassLine, type ClassPart } from './class.ts';

export type ClassAbout = { children: readonly string[]; skills: readonly string[]; plan: string };
export const CLASS_WHY = {
  FORM: 'It is empty, too long or not in plain English', PART: 'It stands in a part that an AI may not write', PASSAGE: 'It names a passage that does not exist', NO_SOURCE: 'Its words are not in the passage it names', LONG: 'Its quote is longer than 12 words', THIN: 'Its source is only a name, one loose word or praise for nobody',
  WRONG_CHILD: 'Its words are not clearly about this child', NO_CHILD: 'It does not say which child it is about', UNKNOWN_CHILD: 'It is about a child who is not in this class', ONE_CHILD: 'It speaks of one child in a line for the whole class', NAME: 'It holds a name nobody said',
  FORBIDDEN: 'It holds a score, a comparison, a diagnosis or something about harm', NUMBER: 'It holds a number nobody said', PRAISE: 'It praises, and its passage does not', TROUBLE: 'It speaks of a difficulty, and its passage does not', FIRST: 'It speaks of a first time, and its passage does not',
  SKILL: 'It names a skill that its passage does not', REASON: 'It gives a reason nobody gave', ASKED: 'The coach asked for it or asked about it; nobody said that it was done', NOT_DONE: 'It tells as done what was not done, or not yet', PLAN: 'Its passage holds no plan for the next class', TWICE: 'The same was said in another line',
} as const;
type Why = keyof typeof CLASS_WHY;

const LABEL = 'Child [A-Z]{1,2}(?![A-Za-z])', labels = () => new RegExp(LABEL, 'g');
const word = (src: string) => new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])(?:${src})(?![\\p{L}\\p{M}\\p{N}])`, 'iu');
/** Labels read as a person for the rules that look for harm and for names. */
export const asPerson = (t: string): string => t.replace(labels(), 'him');

const NOT = "not|never|no|cannot|can['’]?t|don['’]?t|didn['’]?t|isn['’]?t|wasn['’]?t|nahi|nahin|nahee|mat|naa?|नहीं|नही|मत|ना|न";
/** "accha", "achha", "acha", "achcha", and with -i and -e: one word, written down in many ways. */
export const ACHHA = 'a(?:ch?)?ch{1,2}[aei]';
/** What a coach says when something was good, in the words of the class. */
const GOOD_SAID = `good|great|nice|nicely|well|excellent|perfect(?:ly)?|super|superb|lovely|wonderful|fantastic|amazing|awesome|brilliant|beautiful(?:ly)?|brave(?:ly)?|bravo|proud|better|best|improv\\w*|correct(?:ly)?|careful(?:ly)?|focus(?:s?ed)|confident(?:ly)?|strong|steady|happy|love[ds]?|like[ds]|enjoy\\w*|fun|worked hard|hard work|yes|wow|wah|waah|shab+aa?sh|sha+baa?sh|${ACHHA}|badh?iya|badhiya|sahi|sundar|kamaa?l|zabardast|mast|behtar\\w*|mehnat|himmat|theek|khush|maza+|mazaa|अच्छ[\\p{L}\\p{M}]*|शाबाश|शाबास|बढ़िया|बढ़िया|सही|सुंदर|सुन्दर|कमाल|वाह|बेहतर[\\p{L}\\p{M}]*|मेहनत|हिम्मत|मस्त|ठीक|मज़ा|मजा|खुश|बहादुर|सुधार[\\p{L}\\p{M}]*|गुड|वेरी गुड|एक्सीलेंट|परफेक्ट|नाइस|वेल डन`;
const GOOD = word(GOOD_SAID), /** "Not good", "accha nahi". */ NOT_GOOD = word(`(?:${NOT}) (?:[\\p{L}\\p{M}]+ ){0,2}(?:${GOOD_SAID})|(?:${GOOD_SAID}) (?:[\\p{L}\\p{M}]+ ){0,1}(?:nahi|nahin|नहीं|नही)`);
/** Praise in a line, in English. "Worked on", "tried" and "practised" are none. */
const PRAISES = word("good|great(?:ly)?|nice(?:ly)?|well|excellent(?:ly)?|perfect(?:ly)?|super|superb(?:ly)?|lovely|wonderful(?:ly)?|fantastic|amazing(?:ly)?|awesome|brilliant(?:ly)?|beautiful(?:ly)?|brave(?:ly|ry)?|proud(?:ly)?|better|best|improv\\w*|correct(?:ly)?|careful(?:ly)?|confiden\\w*|strong(?:ly)?|stead(?:y|ily)|happ(?:y|ily)|enjoy\\w*|love[ds]?|fun|successful(?:ly)?|success|impress\\w*|progress\\w*|smooth(?:ly)?|graceful(?:ly)?|praise[ds]?|effort|focus(?:s?ed)|attentive(?:ly)?|worked (?:very |really |so )?hard|managed|achiev\\w*|excel\\w*|shone|with ease|easily");
const HARD_SAID = `hard|difficult\\w*|tough|tricky|struggl\\w*|trouble|problem|wrong|mistakes?|slow(?:ly|er)?|again|more|still|need\\w*|try|careful|bend|bent|loose|weak|forgot|confus\\w*|tired|mushkil|dikkat|galat|galti|dobaa?ra|phir|thoda|kamzor|मुश्किल|दिक्कत|गलत|ग़लत|गलती|दोबारा|दुबारा|फिर|थोड़[\\p{L}\\p{M}]*|कमज़ोर|कमजोर|${NOT}`;
const HARD = word(HARD_SAID), TROUBLES = word("struggl\\w*|difficult\\w*|trouble|tricky|tough|challeng\\w*|hard(?! work)(?:er)?(?<!work(?:ed|s|ing)? (?:very |really |so )?hard)|weak\\w*|could not|couldn['’]t|cannot|can['’]t|did not|didn['’]t|mistakes?|wrong(?:ly)?|failed|forgot|confus\\w*|unable|poor(?:ly)?");
const FIRST_SAID = word("first (?:\\w+ )?time|first ever|finally|at last|(?:pehli|pahli|pehli) (?:baa?r|dafa)|aakhir\\w*|पहली (?:बार|दफ़ा|दफा)|आख़िर[\\p{L}\\p{M}]*|आखिर[\\p{L}\\p{M}]*"), FIRSTS = word("first (?:\\w+ )?time|first ever|(?:his|her|their) (?:very )?first|finally|at last|never before|new achievement|milestone");
const REASON_SAID = word("because|cause|since|so|due|as|that['’]?s why|kyu?n?ki|kyon?ki|isliye|is liye|wajah|क्योंकि|क्यूंकि|इसलिए|वजह"), REASONS = word("because|since|due to|thanks to|as a result|so that|therefore|which (?:shows|means|helped)|after practi[sc]ing|owing to|that is why|by practi[sc]ing");
/** The coach asks somebody to do it: "bend your knees", "ghutne modo". Whether it was done nobody said. */
const ORDERS = word("your|yours|please|bend|keep|look|jump|hold|stretch|lift|put|tuck|push|pull|roll|turn|come|go|stand|sit|try|do|don['’]?t|let['’]?s|listen|watch|point|raise|straighten|relax|wait|stop|start|run|walk|apn[aei]|[a-z]{2,}(?:iye|iyega)|kar(?:o|na)|rakh(?:o|na)|dekh(?:o|na)|mod(?:o|na)|utha(?:o|na)|aa?o|jaa?o|chalo|lao|khol(?:o|na)|sun(?:o|na)|baith(?:o|na)|bhag(?:o|na)|kud(?:o|na)|kood(?:o|na)|khade|अपन[ाेी]|[\\p{L}\\p{M}]+(?:ो|ओ|िए|िये)");
/** A line that tells of a request, or of practising, says no more than was said. */
const AS_ASKED = word("practi[sc]\\w*|work(?:s|ed|ing)? on|ask\\w*|remind\\w*|told|encourag\\w*|guid\\w*|help\\w*|needs?|should|could|can|keep|try|tries|trying|learn\\w*|remember|focus on|next|more|correct(?:ed|ion)|was shown|is working|still|with support|support");
/** Told as done: "did", "kiya", "you did a cartwheel". */
const DONE_SAID = word("did|done|was|were|has|had|have|got|made|went|came|held|kept|jumped|[a-z]{2,}ed|ho ga(?:ya|yi|ye)|ki(?:ya|ye|yi)|ki|kar (?:liya|li|diya|di)|th[ai]|(?:rahe|gaye|hue|kiye|[a-z]+rte) the|raha|rahi|rahe|hua|hui|किया|किये|की|कर (?:लिया|ली|दिया|दी)|था|थी|थे|रहा|रही|रहे|हुआ|हुई|हो (?:गया|गई|गयी)");
/** "Could not do it" is no order; what it leaves open is looked at below. */
const ABLE = word("can|cannot|could|will|would|(?:ca|could|wo|would)n['’]?t");
/** What a passage says was not done, not yet, or only can be done; and what a line must then say too. The first that fits decides. "On the mat" is no "mat karo". */
const OPEN: readonly (readonly [said: RegExp, told: RegExp])[] = [
  [word("not|never|cannot|(?:ca|do|did|does|is|are|was|were|wo|could|would|should|has|have|had)n['’]?t|nobody|no ?one|none|without|nahi|nahin|nahee|nai|mat (?=kar)|bina|नहीं|नही|मत|बिना"), word("not|never|cannot|\\w+n['’]t|nobody|no one|none|without|struggl\\w*|difficult\\w*|hard|tricky|tough|trouble|unable|learning|needs?|asked|reminded|told|should")],
  [word("almost|nearly|lagbhag|लगभग"), word("almost|nearly|close to|learning")],
  [word("will|[\\p{L}]+['’]ll|going to|gonna|[a-z]+(?:enge|engey|ega|egi|unga|ungi|oge|ogi)|[\\p{L}\\p{M}]+(?:ेंगे|ेगा|ेगी|ूंगा|ूँगा|ूंगी|ूँगी|ोगे|ोगी)"), word("will|going to|next|plan(?:s|ned)?|tomorrow|later|asked|told|reminded|needs?|should|learning")],
  [word("can|could|able to|sak(?:t[aie]|enge|ega|egi|o)|सक(?:त[ाेी]|ेंगे|ेगा|ेगी|ो)"), word("can|could|able|knows how|learning|needs?|asked|should")],
];
/** Does the line tell as done what these words leave open? */
const leftOpen = (said: string, line: string): boolean => { const hit = OPEN.find(([re]) => re.test(said)); return !!hit && !hit[1].test(line); };
const LEAD = `(?:^|[,;.!]\\s*)(?:(?:okay|ok|so|and|${ACHHA}|toh?)[\\s,]+)*`, ASKS = 'who|what|where|why|how|when|which|kya|kaun|kahan|kyun|kaise|kab|क्या|कौन|कहाँ|कहां|क्यों|कैसे|कब', HELPS = 'can|could|did|do|does|are|is|was|were|have|has|will|would';
/** "Did Child A jump", "Child A, did you jump", and never "Child A did the jump". "Do it again" is no question either. */
const QUESTION = new RegExp(`\\?|${LEAD}(?:${ASKS}|(?:${HELPS}) (?:you|we|they|he|she|it|${LABEL}))\\s|${LABEL}[\\s,]+(?:${ASKS}|(?:${HELPS}) (?:you|we|they|he|she))\\s|\\s(?:kya|क्या)\\s*$`, 'iu');
const PLAN_SAID = word("next|tomorrow|later|again|will|we['’]ll|going to|homework|practi[sc]e|plan|week|from now|agl[aei]|kal|phir|dobaa?ra|baad|[a-z]+(?:enge|engey|ega|egi|unga|ungi)|अगल[ाेी]|कल|फिर|दोबारा|बाद|हफ़्ते|हफ्ते|[\\p{L}\\p{M}]+(?:ेंगे|ेगा|ेगी|ूंगा|ूँगा|ूंगी|ूँगी)");
/** One child held against others, beside what the app's own list knows ("better than the others"). */
const COMPARED = new RegExp(`\\b(?:than|unlike|compared (?:to|with)|as \\p{L}+ as|(?:just |much )?like|ahead of|behind)\\s+(?:the\\s+|all\\s+|any\\s+|most\\s+)*(?:${LABEL}|others?|rest|class\\w*|child\\w*|kids?|friends?|every\\w+|any\\w+|group)|\\b(?:the|of all) (?:best|most|only one)\\b|\\bmost of all\\b|\\bstood out\\b|\\bbest of\\b`, 'iu');

const tokens = (t: string): string[] => t.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
/** What a word sounds like without its vowels: "cartwheel" and "कार्टव्हील" are one. */
const bones = (w: string): string => soundsLike(w).replace(/[aeiouyh]/g, '') || soundsLike(w);
const DIRECTION = new Set('forward backward backwards back front side up down left right high low over under with and the for from into straight new work time class game warm free play'.split(' '));
export const holds = (text: readonly string[], w: string): boolean => { const b = bones(w), short = b.length < 3; return text.some(t => { const o = bones(t); return short ? o === b && soundsLike(t)[0] === soundsLike(w)[0] : o.startsWith(b) || (o.length > 2 && b.startsWith(o) && b.length - o.length < 2); }); };
/** The words that make up the skills and the plan. */
const skillWords = (a: ClassAbout): string[] => [...new Set([...a.skills, a.plan].flatMap(tokens).map(w => w.toLowerCase()).filter(w => w.length > 3 && /^[a-z]+$/.test(w) && !DIRECTION.has(w) && !GOOD.test(w)))];

/** Letters and numbers only, and for each where it stood: a quote may differ in capitals, spaces and stops, never in a word. */
function plain(t: string): { s: string; at: number[] } {
  let s = ' '; const at = [0]; for (let i = 0; i < t.length;) { const c = String.fromCodePoint(t.codePointAt(i)!); if (/[\p{L}\p{M}\p{N}]/u.test(c)) for (const l of c.toLowerCase()) { s += l; at.push(i); } else if (!/['’]/.test(c) && s[s.length - 1] !== ' ') { s += ' '; at.push(i); } i += c.length; }
  if (s[s.length - 1] !== ' ') { s += ' '; at.push(t.length); } return { s, at };
}
/** Where these words stand in the passage, as whole words. A label is "Child A" and never "child a". */
function find(passage: string, quote: string): { from: number; to: number } | null {
  const needle = plain(quote).s, hay = plain(passage); if (!needle.trim()) return null; const i = hay.s.indexOf(needle); if (i < 0) return null;
  const from = i ? hay.at[i + 1] : hay.at[1], last = hay.at[i + needle.length - 2], to = last + String.fromCodePoint(passage.codePointAt(last)!).length;
  return (quote.match(labels()) ?? []).join() === (passage.slice(from, to).match(labels()) ?? []).join() ? { from, to } : null;
}

/** Where a sentence surely ends. A comma, a pause written as "..." and a missing stop are no end: whose words those are nobody can say. */
const SURE_END = /(?<![.!?।…])[.!?।](?=\s)/gu;
/** The one sentence in which these words stand, or null when they reach over an end. */
function sentenceOf(text: string, from: number, to: number): string | null {
  let start = 0; for (const m of text.matchAll(SURE_END)) { const end = m.index + 1; if (end <= from) start = end; else return to <= end ? text.slice(start, end) : null; } return text.slice(start);
}

function look(l: Record<string, unknown>, passages: ReadonlyMap<number, string>, about: ClassAbout, skills: readonly string[], names: ReturnType<typeof disguise>): ClassLine | Why {
  const raw = typeof l.text === 'string' ? l.text : ''; if (!CLASS_PARTS.includes(l.part as ClassPart)) return raw ? 'PART' : 'FORM'; const part = l.part as ClassPart;
  if (raw.length > CLASS.line || typeof l.quote !== 'string') return 'FORM'; if (forbidden(raw) || COMPARED.test(raw) || safetyOf(raw) || safetyOf(asPerson(raw))) return 'FORBIDDEN';
  const line = cleanLine(raw, CLASS.line); if (!line) return 'FORM'; const passage = passages.get(l.n as number); if (passage === undefined) return 'PASSAGE';
  const place = find(passage, l.quote); if (!place) return 'NO_SOURCE'; const quote = passage.slice(place.from, place.to), scope = around(passage, place.from, place.to);
  // What an AI is never given is never a source either.
  if (safetyOf(passage) || safetyOf(asPerson(passage))) return 'FORBIDDEN';
  if (quote.trim().split(/\s+/).length > CLASS.quoteWords) return 'LONG';
  const own = tokens(quote.replace(labels(), ' ')), all = tokens(passage.replace(labels(), ' ')); if (own.length < 2 && own.length !== all.length || !own.length) return 'THIN';
  const inText = [...new Set(line.match(labels()) ?? [])], inQuote = [...new Set(quote.match(labels()) ?? [])], inScope = [...new Set(scope.match(labels()) ?? [])], inPassage = [...new Set(passage.match(labels()) ?? [])], child = typeof l.child === 'string' && l.child.trim() ? l.child.trim() : null;
  // Where several children are named, only the sentence itself can prove a line; the rest of the passage may only speak against it.
  const several = inPassage.length > 1, sentence = sentenceOf(passage, place.from, place.to), inSentence = [...new Set(sentence?.match(labels()) ?? [])], heard = several ? sentence ?? quote : passage;
  if (child === null && (part === 'child' || part === 'parent')) return 'NO_CHILD';
  if (child !== null) {
    if (!CLASS.label.test(child) || !about.children.includes(child)) return 'UNKNOWN_CHILD'; if (part === 'done' || part === 'worked' || part === 'hard') return 'ONE_CHILD'; if (inText.some(x => x !== child)) return 'WRONG_CHILD';
    // A sentence that names more than one child says nothing sure about any of them: not by grammar, not by "he" or "the second one" (ruling of 31 Dec 2026). A missing line is allowed, a wrong child never.
    if (!inPassage.includes(child) || (several && (!inQuote.includes(child) || inSentence.length !== 1))) return 'WRONG_CHILD'; const read = inScope.includes(child) ? scope : passage;
    if (onlyWith(read, child) || standing(read, child) === 'ask') return 'WRONG_CHILD';
  } else if (inText.length) return 'ONE_CHILD';
  // Words about several children may stand in the class part, for no child: as what was done or is planned. Their praise and their trouble are theirs and not the whole class's.
  else if (inPassage.length && !(inSentence.length > 1 && (part === 'done' || part === 'next') && !PRAISES.test(line) && !TROUBLES.test(line) && !FIRSTS.test(line))) return 'ONE_CHILD';
  else if (!own.some(w => !GOOD.test(w) && !FILLER.test(w))) return 'THIN';
  const him = asPerson(line); if (names.hide(him).labels.length || names.strays(him, `${asPerson(heard)} ${about.skills.join(' ')}`)) return 'NAME';
  if (!numbersSaid(line.replace(labels(), ''), heard)) return 'NUMBER';
  const said = tokens(heard), praised = GOOD.test(scope) && !NOT_GOOD.test(scope), asked = QUESTION.test(passage), order = ORDERS.test(scope) && !DONE_SAID.test(scope) && !ABLE.test(scope);
  if (PRAISES.test(line) && !AS_WISH.test(line) && !praised) return 'PRAISE'; if (FIRSTS.test(line) && !FIRST_SAID.test(heard)) return 'FIRST'; if (REASONS.test(line) && !REASON_SAID.test(heard)) return 'REASON';
  if ((part === 'hard' || TROUBLES.test(line)) && !HARD.test(heard)) return 'TROUBLE';
  if (tokens(line).some(t => { const w = skills.find(k => holds([t], k)); return !!w && !holds(said, w); })) return 'SKILL';
  // Beside the words themselves the whole passage is asked, unless they stand on their own: praise, or something that was done.
  if (part !== 'next' && (leftOpen(scope, line) || (!praised && !DONE_SAID.test(scope) && leftOpen(passage, line)))) return 'NOT_DONE';
  if (part === 'next') { if (!PLAN_SAID.test(heard) && !/^(?:You could|Child [A-Z]{1,2} could)\b/.test(line)) return 'PLAN'; }
  else if (asked || (order && !praised && !AS_ASKED.test(line))) return 'ASKED';
  return { part, child, text: /[!?…]$/.test(line) ? line : `${line}.`, quote, n: l.n as number };
}
/** "You could practise a better hold": a wish, no praise. */
const AS_WISH = /^You could\b/;
/** Words that say nothing about what was done, or by whom. */
const FILLER = word('very|so|really|too|job|done|much|a|the|that|this|is|was|it|ok|okay|now|yes|today|again|bahut|bohot|hai|tha|kiya|ab|aaj|ek|dum|wow|come|on|बहुत|है|था|थी|किया|अब|आज|वेरी|जॉब|डन');

/** `raw`: a list of lines, or `{ lines }`. Null: this is no answer in the form that was asked for. Passages, lines and `about` hold labels, never names; so do the texts that come back. */
export function checkClassLines(raw: unknown, passages: readonly { n: number; text: string }[], about: ClassAbout): { lines: ClassLine[]; dropped: ClassDropped[] } | null {
  const given: unknown = Array.isArray(raw) ? raw : (raw as { lines?: unknown } | null | undefined)?.lines; if (!Array.isArray(given)) return null;
  const lines: ClassLine[] = [], dropped: ClassDropped[] = [], seen = new Set<string>(), book = new Map(passages.map(p => [p.n, p.text])), skills = skillWords(about), names = disguise([], [], about.skills);
  for (const l of list(given.slice(0, CLASS.lines))) {
    const line = look(l, book, about, skills, names), key = typeof line === 'string' ? '' : `${line.part} ${line.child} ${line.text.toLowerCase()}`, why = typeof line === 'string' ? line : seen.has(key) ? 'TWICE' : null;
    if (why) dropped.push({ text: typeof l.text === 'string' ? l.text.slice(0, CLASS.line) : '', why: CLASS_WHY[why] }); else { seen.add(key); lines.push(line as ClassLine); }
  }
  return { lines, dropped };
}
