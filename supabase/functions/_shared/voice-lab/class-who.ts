// Whose words are these, and is it real praise? The structure of contract 20 (docs/product/class-listener/CONTRACT.md): proof is asked for, and what is not proved is no.
// For the server and the phone alike. Everything is read in labels ("Child A"). No service and no address stands here.
import { isThing } from '../review/doer.ts';
import { soundsLike } from '../review/names.ts';

const LABEL = /Child [A-Z]{1,2}(?![A-Za-z])/g, word = (src: string) => new RegExp(`^(?:${src})$`, 'iu');
/** Without what no eye can see, and with every letter in its plain form: nobody hides behind a label with a hidden sign in it. */
export const seen = (t: string): string => t.normalize('NFKC').replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, '');
/** What a word sounds like without its vowels: "cartwheel" and "कार्टव्हील" are one. */
const bones = (w: string): string => soundsLike(w).replace(/[aeiouyh]/g, '') || soundsLike(w);
export const holds = (text: readonly string[], w: string): boolean => { const b = bones(w), short = b.length < 3; return text.some(t => { const o = bones(t); return short ? o === b && soundsLike(t)[0] === soundsLike(w)[0] : o.startsWith(b) || (o.length > 2 && b.startsWith(o) && b.length - o.length < 2); }); };
/** "achha", "acha", "achcha", "accha", with -i and -e: one word, written down in many ways. */
export const ACHHA = 'a(?:ch?)?ch{1,2}[aei]';

/** Short words that may end a sentence. Any other short one before a stop ("Mr.", "vs.", "no.", "3.") may be cut short, and proves no end. */
const ENDS = word('it|up|now|out|too|you|me|us|day|two|six|yes|leg|toe|arm|hip|mat|off|fun|see|try|run|sit|do|go|so|in|on|hai|tha|thi|the|ho|jao|aao|lo|karo|kar|ab|ki|well|good'), CUT_SHORT = word('prof|capt|asst|dept|approx|misc|miss|messrs|insp|supt|squad');
/** Where a sentence surely ends: "!", "?", "।", or one "." behind a whole word, and no small letter behind it. A comma, "..." and a missing stop are no end: whose words those are nobody can say. */
function endsAt(t: string): number[] {
  return [...t.matchAll(/(?<![.!?।…])[.!?।](?=\s+(\S))/gu)].filter(m => {
    if (/[a-z]/.test(m[1])) return false; if (m[0] !== '.') return true; const before = t.slice(0, m.index); if (/Child [A-Z]{1,2}$/.test(before)) return true;
    const last = /[\p{L}\p{M}]+$/u.exec(before)?.[0] ?? ''; return !/[.\p{N}'’-]$/u.test(before.slice(0, before.length - last.length)) && !CUT_SHORT.test(last) && (last.length > 3 || ENDS.test(last) || /^[\p{Script=Devanagari}]{2,}$/u.test(last));
  }).map(m => m.index + 1);
}
/** The one sentence in which these words stand, or null when they reach over an end. */
export function sentenceAt(text: string, from: number, to: number): string | null {
  let start = 0; for (const end of endsAt(text)) { if (end <= from) start = end; else return to <= end ? text.slice(start, end).trim() : null; } return text.slice(start).trim();
}

/** Small words that stand for a person; they are a closed list in both languages. "I", "you" and "we" are the coach, the child and the class. */
const HE = word("s?he|him|hers?|his|(?:him|her)self|(?:s?he)['’](?:s|ll|d)|who|whose|whom|somebody|someone|anybody|anyone|nobody|w(?:oh?|eh)|voh?|[uiv]s+(?:ney?|ko|k[aei]|se|i|me|mein|par|pe)|[uij]nh?(?:on?ne|e|en|ko|k[aei]|se)|jis\\w*|kis(?:i|ne|ko|k[aei]|se)|kaun|koi|jo|d[ou]{1,2}s+a?r[aeiy]\\w*|[wv]aa?l[aeiy]\\w*|उस\\S*|इस\\S*|उन\\S*|इन\\S*|जिस\\S*|किस\\S*|कोई|कौन|जो|वह|वो|वे|दूसर\\S*|दुसर\\S*|\\S*वाल[ाीे]");
const THEY = word("they|them|their|theirs|themselves|they['’]\\w+|others?|else|rest|both|every(?:one|body)|all of|each|ye|yeh|dono|teen?on|sab\\w*|baa?ki|log|logon|यह|ये|दोनों|तीनों|सब\\S*|सभी|बाकी|बाक़ी|लोग\\S*");
/** People by what they are. A child of the class is never called so in proof of a line. */
const SOMEBODY = word("mr|mrs|ms|dr|st|prof|sir|madam|ma['’]?am|miss|boys?|girls?|kids?|bab(?:y|ies)|guys?|man|men|wom[ae]n|lad(?:y|ies)|friends?|partners?|mates?|\\w+mates?|(?:grand)?(?:mothers?|fathers?|parents?)|moms?|mums?|mumm?y|dads?|daddy|papa|sisters?|brothers?|siblings?|twins?|cousins?|aunt\\w*|uncles?|famil(?:y|ies)|students?|teachers?|coach(?:es)?|teams?|groups?|players?|captain|champ|star|beta|beti|bach?ch?[aeo]n?|la[dr]k[aei]\\w*|bhai\\w*|bhaiya|beh?[ae]n|bah[ae]n|didi|dost\\w*|maa|mata|pita\\w*|dadi|dada|nani|nana|chacha|chachi|mama|mami|बच्च\\S*|लड़क\\S*|लड़क\\S*|बेट[ाीे]|भाई\\S*|भैया|बहन\\S*|दीदी|दोस्त\\S*|मम्मी|माँ|मां|पापा|पिता\\S*|दादी|दादा|नानी|नाना|चाचा|चाची|मामा|मामी|सर|मैडम|टीचर\\S*|कोच|टीम|ग्रुप|फ्रेंड\\S*|पार्टनर|चाइल्ड");
/** Kind words for the child itself, when they stand right beside the label. */
const DEAR = '(?:beta|beti|बेटा|बेटी|champ|star|good boy|good girl)', ORDER = word('first|second|third|fourth|fifth|sixth|former|latter|last|next|pa?e?h[ae]?l[aei]|teesr[aei]|tisr[aei]|chauth[aei]|aa?kh[ie]?ri|agl[aei]|पहल[ाीे]|तीसर[ाीे]|चौथ[ाीे]|आख़?िरी|अगल[ाीे]');
const COUNTED = word('time|times|try|round|class|week|day|half|more|two|three|minute|hand|leg|arm|foot|knee|side|step|by|baa?r|dafa|hafte|बार|क्लास|हफ़्ते|हफ्ते|दिन');
const split = (t: string): string[] => t.match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}]+)*|[^\s\p{L}\p{M}\p{N}'’]/gu) ?? [];
const isSkill = (w: string, skills: readonly string[]): boolean => !SOMEBODY.test(w) && skills.some(s => s.length > 3 ? w.length > 3 && holds([w], s) : s.toLowerCase() === w.toLowerCase());
const without = (t: string): string => seen(t).replace(new RegExp(`(?:(?<![\\p{L}\\p{M}])${DEAR}\\s+)?${LABEL.source}(?:\\s+${DEAR}(?![\\p{L}\\p{M}]))?`, 'gu'), ' § ');
/** Is one single person meant beside the labels: "the second one", "doosri", "she", "child b"? `skills`: words of the class that are no person. */
function single(words: readonly string[], skills: readonly string[]): boolean {
  return words.some((w, i) => {
    const next = words[i + 1] ?? '', before = words[i - 1] ?? '', thing = isThing(next) || COUNTED.test(next) || isSkill(next, skills);
    if (/child(?!ren|hood)|चाइल्ड/iu.test(w) || HE.test(w)) return true; if (/^(?:us|is|in|un)$/i.test(w)) return /^(?:ne|ko|k[aei]|se)$/i.test(next); if (/^(?:ones?)$/i.test(w)) return !thing; if (/^(?:other|another)$/i.test(w)) return !thing;
    if (/^(?:use|ise|usey)$/i.test(w)) return !/^(?:your|the|a|both|more|less|apn[aei]|you|it)$/i.test(next) && !thing; if (/^number$/i.test(w)) return !!next; if (/^ek$|^एक$/iu.test(w)) return /^(?:ne|ko|ने|को)$/iu.test(next);
    if (ORDER.test(w)) return !thing && (/^(?:the|this|that|my|our|and|aur|और)$/iu.test(before) || /^(?:ne|ko|ka|ki|ke|ने|को|का|की|के|was|is|did|has|had|very|bahut|बहुत|do)$/iu.test(next));
    // "Child A and B": a letter alone is a label cut short.
    return /^[B-HJ-Z]$/.test(w) || (w === 'A' && i > 0);
  });
}
/** Somebody beside the child who is named, in one sentence. Two labels are looked at where the labels are read. */
export function otherPerson(sentence: string, skills: readonly string[]): boolean { const w = split(without(sentence)); return single(w, skills) || w.some((x, i) => THEY.test(x) ? !(/^others?$/i.test(x) && isThing(w[i + 1] ?? '')) : SOMEBODY.test(x)); }
/** One child is meant, and not named: such words belong to nobody, and are not the class's either. */
export const oneOfThem = (sentence: string, skills: readonly string[]): boolean => single(split(without(sentence)), skills);

const VERY = '(?:very|so|really|super|bahut|bohot|bohut|bahot|बहुत)(?:\\s+(?:hi|ही|very))?', KIND = `good|great|nice|well|${ACHHA}|badh?iya|sundar|mast|अच्छ[ाीे]|बढ़िया|बढ़िया|सुंदर|सुन्दर`;
/** Praise that is nothing else. A lone "achha", "good" or "nice" is not here: it is just as often "okay". */
const PRAISE = new RegExp(`(?<![\\p{L}\\p{M}])(?:${VERY}\\s+(?:${KIND}|nicely|brave|proud of you)(?!\\s+(?:se|से)(?![\\p{L}\\p{M}])(?!\\s+(?:kiya|ki|किया|की)(?![\\p{L}\\p{M}])))|well done|(?:good|great|nice|super|lovely|excellent) (?:job|work)|proud of you|much better|excellent|superb|brilliant|fantastic|wonderful|awesome|amazing|outstanding|bravo|perfect(?:ly)?|worked (?:(?:very|so|really) )?hard|(?:${VERY} )?mehnat ki(?:ya)?|(?:बहुत )?मेहनत की|shab+aa?sh|sha+baa?sh|badh?iya|kamaa?l|zabardast|waa?h|शाबाश|शाबास|बढ़िया|बढ़िया|कमाल|वाह|वेरी गुड|वेल डन|गुड जॉब|एक्सीलेंट|परफेक्ट)(?![\\p{L}\\p{M}])`, 'giu');
const MAYBE = word(`good|great|nice|lovely|beautiful|super|${ACHHA}|sundar|अच्छ[ाीे]|सुंदर|सुन्दर|गुड|नाइस`), IS_ACHHA = word(`${ACHHA}|अच्छ[ाीे]`), HOW = word('well|nicely|beautifully|better|brave|bravely|confident|confidently|focused|steady|strong|careful|carefully|improved');
const DID = word('did|done|was|were|is|are|kept|held|made|went|jumped|landed|balanced|worked|played|practi[sc]ed|finished|rolled|stretched|listened|performed|danced|sang|ran|tried|has|doing|looking|kiya|kiye|kar(?:ti|ta)|tha|thi|raha|rahi|hai|किया|किये|था|थी|रहा|रही|है');
/** Between the label and the praise only these may stand, and things a child has or does. */
const LINK = word("ne|ने|k[aei]|का|की|के|you|you['’]re|your|that|that['’]s|this|it|it['’]s|a|an|the|today|aaj|आज|also|bhi|भी|just|really|very|so|such|all|both|am|i|i['’]m"), LEAD = word("wow|ok|okay|oh|yes|yeah|haan|haa|arre|are|arey|and|aur|और|अरे|हाँ|हां|so|now|ab|today|aaj|आज|you|you['’]re|that|that['’]s|it|it['’]s|this|was|were|is|a|an|the|what|such|i|i['’]m|am|§");
/** What a child only carries or wears is not what it did. */
const GEAR = word('clothes|shoes?|dress|bag|bottle|book|notebook|racket|bat|ball|mat|pencil|brush|costume|name|naam|face|eyes?|aankh\\w*|kapde|joot\\w*|kitaab|copy|नाम|कपड़े|जूते|किताब|आँख\\S*|आंख\\S*');
const own = (w: string, skills: readonly string[]): boolean => (isThing(w) && !/ing$/i.test(w) && !GEAR.test(w)) || isSkill(w, skills) || /^(?:job|work|straight)$/i.test(w);
/** What makes every praise in a sentence doubtful: it is denied, wished, asked or only supposed. "On the mat" denies nothing. */
const DOUBT = /(?<![\p{L}\p{M}])(?:not|never|no|cannot|\p{L}+n['’]t|nobody|none|without|hardly|if|unless|whether|wish|hope|should|would|might|must|maybe|almost|nearly|nahi|nahin|nahee|nai|bina|agar|shayad|kaash|chahiye|lagbhag|mat(?=\s+\p{L}+(?:o|na)(?!\p{L}))|नहीं|नही|मत|बिना|अगर|शायद|काश|चाहिए|लगभग)(?![\p{L}\p{M}])|\?/iu;
/**
 * A child is called to the mat: "shabash Child A ki baari", "well done Child A, now you try". The praise in front is then as often for the child who just finished, so like a doubt it makes every praise of the sentence nobody's.
 * A bare "next" or "now" counts only as the last word behind the label: "very good Child A, next week we roll" is praise and then a plan.
 */
const HAND_OVER = new RegExp(`(?<![\\p{L}\\p{M}])(?:${[
  'turns?|baa?r[iy]|बारी|टर्न|come|aa*o|aa\\s+jao?|aajao?|aa?iye|आओ|आ\\s*जा(?:ओ)?|आइए|start|shuru|शुरू|go\\s+ahead|you\\s+(?:try|go)|your\\s+go|you(?:\\s+a|[\'’])re\\s+up',
  '(?:is|are|am|be|go|goes|you|up|[\\p{L}\\p{M}]+[\'’](?:s|re))\\s+next(?!\\s+(?:class|week|time|month|year|day|session|term)(?![\\p{L}\\p{M}]))',
  '(?:now|ab|अब)\\s+(?:it\\s+is\\s+|it[\'’]s\\s+)?(?:you|tu|tum|aap|तू|तुम|आप)[\\p{L}\\p{M}]*', '(?:tu|tum|aap|तू|तुम|आप)\\s+(?:try|karo|kariye|kijiye|dikhao|ट्राई|करो|करिए|कीजिए|दिखाओ)',
  '(?:your|k[aei]|tumhar[aei]|aapk[aei]|का|की|के|तुम्हार[ाीे]|आपक[ाीे])\\s+(?:number|chance|नंबर|नम्बर|चांस)', `${LABEL.source}(?:\\s+${DEAR})?[\\s,]+(?:next|now|ab|अब)\\s*$`,
].join('|')})(?![\\p{L}\\p{M}])`, 'iu');
const LATER = word("will|\\w+['’]ll|can|could|going|gonna|let['’]?s|[a-z]+(?:enge|engey|ega|egi|unga|ungi|oge|ogi)|sak(?:t[aie]|o)|[\\p{L}\\p{M}]+(?:ेंगे|ेगा|ेगी|ूंगा|ूँगा|ूंगी|ूँगी|ोगे)|सकत[ाीे]");
export type Praise = { /** A word of praise stands here. */ any: boolean; /** One of them is this child's, by the words themselves. */ own: boolean; /** Each of them is. */ all: boolean; /** And nothing in the sentence takes it back or turns it into something else: fit for the parents. */ clear: boolean };
/**
 * The closed form of praise for the parents. Each word gets one letter, and every part between commas must fit as a whole; a word that has no letter fits nowhere. So "well done Child A, get ready" is no draft, and nobody has to know "get ready".
 * S the child, P praise that can describe ("very good"), E praise that is a call of its own ("shabash", "well done": a thing behind it is an order), o an opening, y today, a an article, d done, b a part of the body, j how it is held, n a thing or skill, i a place, k a link.
 */
const FORM: readonly (readonly [string, RegExp])[] = [
  ['o', word('wow|ok|okay|oh|yes|yeah|haan|haa|arre|arey|अरे|हाँ|हां')], ['y', word('today|aaj|आज')], ['a', word('an?|the')], ['d', word('done|kiya|kiye|tha|thi|hai|raha|rahi|किया|किये|था|थी|है|रहा|रही')],
  ['b', word('legs?|knees?|toes?|arms?|feet|hands?')], ['j', word('straight|pointed')], ['i', word('in|on|with|mein|में')],
], CALLED_OUT = word(`(?:good|great|nice|super|lovely|excellent) (?:job|work)|well done|(?:${VERY}\\s+)?proud of you|much better|bravo|shab+aa?sh|sha+baa?sh|waa?h|शाबाश|शाबास|वाह|वेल डन|गुड जॉब`);
const SAID = '(?:P[jnb]*d*(?:ia?[jnb]+)?d*|Ed*)', OPENING = /^[oy]*S?y?$/, PRAISING = new RegExp(`^[oy]*(?:[kady]*${SAID}y?)?(?:Sy?(?:jb+|(?:[kadyjnb]*${SAID})+)?y?)?$`);
/** Does the whole sentence fit? The first part may be a mere opening; a later one without praise only the child's label: "well done, ok Child A" calls the next one. */
const fits = (letters: string): boolean => letters.split(',').every((part, i) => /[PE]/.test(part) ? PRAISING.test(part) : i === 0 ? OPENING.test(part) : part === 'S');
/**
 * Praise belongs to a child only in one of two forms: PRAISE (thing) "Child A", or "Child A" (link, thing) PRAISE. Any word between that is not known breaks the tie, and so does any word in front that is no mere opening.
 * "Child A sit the red shirt was great": "sit" breaks it. "Good, Child A bend your knees": the comma does.
 */
export function praiseIn(sentence: string, child: string, skills: readonly string[]): Praise {
  const text = seen(sentence).trim().replace(/[.!।]+$/u, ''), called: boolean[] = [], w = split(text.replace(LABEL, l => (l === child ? ' § ' : ' ¤ ')).replace(new RegExp(`(?<=§)\\s+${DEAR}(?![\\p{L}\\p{M}])|(?<![\\p{L}\\p{M}])${DEAR}\\s+(?=§)`, 'giu'), ' ').replace(PRAISE, x => { called.push(CALLED_OUT.test(x)); return ' ★ '; }));
  const doubt = DOUBT.test(sentence) || HAND_OVER.test(text), at = w.flatMap((x, i) => x === '★' || MAYBE.test(x) || (HOW.test(x) && DID.test(w[/^(?:very|so|really|bahut|बहुत)$/iu.test(w[i - 1] ?? '') ? i - 2 : i - 1] ?? '')) || /^improved$/i.test(x) ? [i] : []).filter(i => !(IS_ACHHA.test(w[i]) && /^(?:se|से)$/iu.test(w[i + 1] ?? '') && !DID.test(w[i + 2] ?? '')));
  const opens = (i: number): boolean => { for (let k = i - 1; k >= 0 && !/^[,;:]$/.test(w[k]); k--) if (!LEAD.test(w[k]) && w[k] !== '★') return false; return true; };
  const real = (p: number): boolean => { const x = w[p], next = w[p + 1]; if (x === '★' || HOW.test(x)) return true; if (IS_ACHHA.test(x)) return DID.test(next ?? '') || (/^(?:achhi|अच्छी)$/iu.test(x) && /^(?:ki|की)$/iu.test(next ?? '')); return next === undefined || next === ',' || own(next, skills) || (next === '§' && p + 2 === w.length) || (p > 0 && DID.test(w[p - 1])); };
  const tied = (p: number): boolean => {
    if (doubt || !real(p)) return false;
    // PRAISE (thing) "Child A"
    let i = p + 1; while (i < w.length && (own(w[i], skills) || /^(?:today|aaj|आज)$/iu.test(w[i]))) i++; if (w[i] === ',' && w[i + 1] === '§' && i + 2 === w.length) i++;
    if (w[i] === '§' && opens(p)) { const next = w[i + 1] ?? ''; return !/^(?:ne|ko|se|ने|को|से|and|or|aur|ya|और|या|&|\/)$/iu.test(next) && (!/^(?:k[aei]|का|की|के)$/iu.test(next) || own(w[i + 2] ?? '', skills)); }
    // "Child A" (link) PRAISE, with at most one comma right behind the label.
    let k = p - 1; while (k >= 0 && (LINK.test(w[k]) || DID.test(w[k]) || own(w[k], skills) || (w[k] === ',' && w[k - 1] === '§')) && !LATER.test(w[k])) k--;
    if (k < 0 || w[k] !== '§' || !opens(k)) return false; for (let n = p + 1; n < w.length && w[n] !== ','; n++) if (/^(?:by|from|of|for|to|than|like|laga|lagi|लगा|लगी)$/iu.test(w[n])) return false; return true;
  };
  const ties = at.map(tied), mine = ties.includes(true), all = !ties.includes(false); let star = 0;
  const letters = w.map((x, i) => x === '★' ? (called[star++] ? 'E' : 'P') : x === '§' ? 'S' : /^[,;:]$/.test(x) ? ',' : at.includes(i) ? 'P' : FORM.find(([, re]) => re.test(x))?.[0] ?? (own(x, skills) ? 'n' : LINK.test(x) || DID.test(x) || /^(?:what|were)$/i.test(x) ? 'k' : '?')).join('');
  return { any: at.length > 0, own: mine, all, clear: mine && all && fits(letters) };
}
const GROUP = word("we|us|our|all|every(?:one|body)|class|children|kids|guys|team|they|them|hum|ham|humne|sab\\w*|log|logon|bach?ch(?:on|o)|हम|हमने|सब\\S*|सभी|लोग\\S*|बच्चों|बच्चो"), YOU = word("you|your|yours|you['’]\\w+|tu|tum\\w*|tune|aap\\w*|तू|तुम\\S*|तूने|आप\\S*");
/** "You did very well", "very good straight legs": one child may be meant, and nobody says which. It goes to nobody, so not to the class. */
export const forNobody = (sentence: string): boolean => { const w = split(seen(sentence).replace(PRAISE, ' ★ ')); return !w.some(x => GROUP.test(x)) && w.some(x => x === '★' || MAYBE.test(x) || HOW.test(x) || YOU.test(x)); };
/** Does the quote take whole parts of the sentence, from one comma to another? A praise cut out of its words may mean something else. */
export const wholeParts = (sentence: string, quote: string): boolean => { const at = sentence.indexOf(quote); return at >= 0 && /(?:^|[,;:]\s*)$/.test(sentence.slice(0, at)) && /^\s*(?:$|[,;:.!।])/.test(sentence.slice(at + quote.length)); };
/** Words beside the quote, in the same part of the sentence, deny it: "Child A did it" out of "Child A did it nahi". */
export function deniedBeside(sentence: string, quote: string): boolean { const at = sentence.indexOf(quote); if (at < 0) return true; const before = /[^,;:]*$/.exec(sentence.slice(0, at))![0], after = /^[^,;:]*/.exec(sentence.slice(at + quote.length))![0]; return DOUBT.test(`${before} ${after}`) && !DOUBT.test(quote); }
/** Something went well for the class: real praise, not a lone "achha" and not in a request. */
export function wentWell(sentence: string, skills: readonly string[]): boolean {
  if (DOUBT.test(sentence)) return false; const w = split(seen(sentence).replace(PRAISE, ' ★ ')); return w.some((x, i) => x === '★' || (IS_ACHHA.test(x) ? DID.test(w[i + 1] ?? '') : MAYBE.test(x) ? own(w[i + 1] ?? '', skills) || DID.test(w[i - 1] ?? '') : HOW.test(x) && w.slice(0, i).some(y => DID.test(y))));
}
