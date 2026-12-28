// Is the named child the one these words are about? (P314, 28 Dec 2026.) "The child behind Rehan fell", "Rehan's mother was crying", "Everyone except Rehan" name him and mean somebody else.
// Reads words in which every name is a label ("Child A"). Used by the server (material.ts) and by the phone's fixed rules (src/v6/review/sort.ts).
import { doesIt, nobodysName } from './names.ts';

/** `sure`: the child does it, and nobody else is spoken of. `guess`: the child does it, and others are there, also "he" or "she". `ask`: somebody else does it, or may. */
export type Standing = 'sure' | 'guess' | 'ask';
const L = '[\\p{L}\\p{M}]', END = `(?!${L})`, START = `(?<!${L})`, LABEL = 'Child [A-Z]{1,2}(?![A-Za-z])', AND = `(?:\\s*,\\s*(?:and\\s+)?|\\s+(?:and|aur|और|&)\\s+)`;
/** Somebody else may be meant: "he", "usne", or a new part of the sentence that begins with "her". "His left foot" alone is no doubt, nor "helped a friend": who does something is read below. */
const ANOTHER = /(?<![\p{L}\p{M}])(?:s?he|they|him|them|usne|uska|uski|uske|usko|(?<!['’]s (?:\p{L}+ )?)use|usse|isne|iska|iski|iske|isko|ise|inko|inka|unko|unka|unki|unke|unhe|unhen|unhone|inhone|woh|wo|vo|उसने|उसका|उसकी|उसके|उसको|उसे|उससे|इसने|इसका|इसकी|इसके|इसको|इसे|इनको|उनको|उनका|उनकी|उनके|उन्हें|उन्होंने|इन्होंने|वह|वो)(?![\p{L}\p{M}])|(?:^|[,;:.!?]\s*|(?<![\p{L}\p{M}])(?:and|but|then|so|while|when|because|aur|phir|और|फिर)\s+)(?:his|her|their|hers)(?![\p{L}\p{M}])/imu;
const FAMILY = 'mothers?|fathers?|moms?|mums?|mumm?(?:y|a)|mommy|dad|daddy|papa|parents?|sisters?|brothers?|siblings?|cousins?|friends?|partners?|grand\\w+|granny|aunt\\w*|uncle|nanny|family|twin|classmates?|neighbou?rs?|teacher|nani|nana|dadi|dada|didi|bhai\\w*|behen|helper|tutor|trainer|driver|maid|nurse|ayah', CALLED = 'sir|didi|bhaiya|uncle|aunty|aunt|madam|mam|ma[\'’]am|teacher|coach';
const HINDI_FAMILY = 'mumm?y|maa|mata|papa|pita\\w*|behen|bahan|didi|bhai\\w*|dost|dadi|dada|nani|nana|chacha|chachi|mama|mami|mausi|bua|parents?|friends?|partner|team|group|मम्मी|माँ|मां|माता|पापा|पिता(?:जी)?|बहन|दीदी|भाई|भैया|दोस्त|दादी|दादा|नानी|नाना|चाचा|चाची|मामा|मामी|मौसी|बुआ|टीम|ग्रुप';
const BEFORE = `like|compared to|${L}+ as|for|it (?:was|is)|behind|beside|besides|next to|near|around|in front of|opposite|ahead of|except(?: for)?|apart from|other than|without|unlike|instead of|in (?:the )?place of|rather than|not|nor|than|or|ya|या|coach|teacher|mr\\.?|mrs\\.?|ms\\.?|sir|madam|uncle|aunty`;
const DOES = `(?:was|is|did|had|has|got|ran|came|went|sat|stood|made|took|said|felt|kept|${L}+ed)${END}`;
/** What a child has: body, voice, moves, work and tools, and every word of what the courses look at (`observe`). People have no end, so behind "Rehan's" and "Rehan ki" only these are the child's own; anything else is asked (P314, 28 Dec 2026). Never a word for a person here. */
const THING = `${L}{2,}(?<!s[iy]bl|darl|\\bk)ing|confidence|focus|balance|(?:body|self|ball|racket|bat|line|finger|pressure|breath|water|space|shape|pitch|safety|spatial|rule|number|colou?r|story|sound|pattern|letter|pencil)[ -]?(?:control|position|awareness|safety|confidence|sense|use|structure|recognition|knowledge|size|grip|flow)?|control|teamwork|footwork|coordination|posture|patience|technique|expression|awareness|vocabulary|rhythm|imagination|play|eyes?|effort|calmness|calculation|swing|beat|overhead|action|participation|organi[sz]ation|grip|arms?|voice|strength|structure|knowledge|recall|memory|formation|reasons|enjoyment|curiosity|creativity|composition|choice|sportsmanship|serve|resilience|accuracy|observation|legibility|left-to-right|flow|independence|fluency|flexibility|estimation|dynamics|cooperation|care|use|`
  + `head|face|neck|shoulders?|elbows?|wrists?|hands?|fingers?|thumbs?|back|chest|hips?|legs?|knees?|ankles?|foot|feet|toes?|heels?|body|breath|smile|energy|mood|attention|concentration|behaviou?r|attitude|manners|listening|stamina|speed|pace|power|aim|shots?|kicks?|jumps?|rolls?|cartwheels?|handstands?|landings?|steps?|stance|turns?|goals?|touch|pass(?:es)?|throws?|catch(?:es)?|stretch(?:es)?|split|pose|dance|song|singing|notes?|scales?|strokes?|drawings?|paintings?|picture|colou?rs?|shad(?:e|es)|lines?|shapes?|craft|work|writing|handwriting|letters?|words?|sentences?|spellings?|sounds?|pronunciation|accent|answers?|questions?|ideas?|story|stories|poem|moves?|movements?|game|performance|progress|improvement|skills?|practice|start|finish|try|tries|attempts?|mistakes?|name|clothes|shoes?|dress|bag|bottle|book|notebook|racket|bat|ball|mat|pencil|brush|costume|homework|attendance|timing|form|shyness|fear|English|Hindi|reading|spelling|maths?`
  + `|haa?th\\w*|pair\\w*|paer|sir|sar|aankh\\w*|kamar|ghutn\\w*|kandh\\w*|ungli\\w*|awaa?z|dhyaa?n|mann|kadam|chaal|pakad|nishana|mehnat|himmat|energy|kaam|khel|naach|gaa?na|chitra|kahani|likhai|lik[h]?avat|padhai|jawa?b|sawaa?l|baari|bari|samajh|yaad\\w*|taal|sur|lay|suru?a[a]?t|koshish|raftaar|saans|naam|kapde|joot\\w*|kitaab|copy|हाथ\\S*|पैर\\S*|सिर|आँख\\S*|आंख\\S*|कमर|घुटन\\S*|कंध\\S*|उंगली|आवाज़|आवाज|ध्यान|मन|कदम|चाल|पकड़|निशाना|मेहनत|हिम्मत|काम|खेल|नाच|गाना|चित्र|कहानी|लिखाई|लिखावट|पढ़ाई|जवाब|सवाल|बारी|समझ|याद|ताल|सुर|लय|शुरुआत|कोशिश|रफ़्तार|सांस|साँस|नाम|कपड़े|जूते|किताब|बैलेंस|बैलन्स|फोकस|जंप|जम्प|किक|शॉट|ड्रॉइंग|डांस|डान्स|स्टेप्?स?|ग्रिप|टर्न|एनर्जी|कॉन्फिडेंस`;
/** Before the thing: "Rehan's first two jumps", "Rehan ki nayi drawing". */
const WHICH = 'own|new|first|second|third|last|next|left|right|front|back|both|two|three|\\d+|big|small|long|short|high|low|soft|hard|good|great|better|best|fine|safe|steady|clean|clear|loud|strong|fair|starting|working|respect for|of|the|on|to|in|with|for|a|her|his|very|naya|nayi|naye|pehla|pehli|pehle|doosr\\w*|accha|acchi|acche|dono|baa?y\\w+|daa?y\\w+|नया|नयी|नई|नए|पहला|पहली|पहले|दूसर\\S*|अच्छ\\S*|दोनों|बाय\\S*|दाय\\S*';
/** "Rehan's shy today": is. */
const IS_SO = 'shy|better|good|great|nervous|tired|happy|sad|calm|brave|confident|focused|ready|very|so|not|getting|still|back|here|absent|late|quick|slow|strong';
const OWN = `(?:(?:${WHICH})\\s+){0,4}(?:${THING}|${IS_SO})${END}`;
/** The words name the child and speak of somebody else. */
const beside = (x: string) => new RegExp(`${START}(?:${BEFORE}|(?:after|before)(?=\\s+${x}(?!\\s+${DOES})))\\s+${x}|${x}['’]s\\s(?!${OWN})|${x} (?:team|group|${CALLED})${END}|${x}\\s*(?:ki|ka|ke|की|का|के)\\s(?!${OWN})|${x}\\s*(?:ko|को) (?:chh?od|छोड)|${x}\\s*(?:ko|को) (?:dekh|देख)|${x}\\s*(?:jais[aei]|जैस[ाीे])${END}|${x}\\s*(?:se|से) (?:zy?[au]a?da|jyada|tez|acch?[aei]|behtar|kam|aage|pehle|bada|badi|ज़्यादा|ज्यादा|तेज़|तेज|अच्छ[ाीे]|बेहतर|कम|आगे|पहले|बड़[ाीे])${END}|${x}[\\s,.-]+(?:i mean|sorry|matlab|मतलब|no,|nahi,)|${x}\\s*(?:nahin?|नहीं)\\s*,|${x}\\s*[/(]\\s*${L}|[/(]\\s*${x}|${x} (?:or|ya|या)${END}`, 'iu');

/** What stands in front of whoever does something. */
const FIRST = new RegExp(`^(?:(?:and|but|while|when|because|as|so|then|until|if|also|today|yesterday|now|later|finally|overall|maybe|yes|first|again|still|only|even|i (?:think|feel|felt|saw|noticed) (?:that)?|aur|lekin|phir|toh?|kyunki|jab|aaj|kal|haan|sirf|bas|और|लेकिन|फिर|तो|क्योंकि|जब|आज|कल|हाँ|हां|सिर्फ|बस|मगर)${END}[\\s,]*)+`, 'iu');
const CUT = new RegExp(`\\s*[,;:.!?।\\n]+\\s*|\\s+(?=(?:and|but|while|when|because|as|so|then|until|aur|lekin|phir|kyunki|jab|और|लेकिन|फिर|क्योंकि|जब|मगर)\\s)`, 'giu');
type Clause = { from: number; to: number };
function clausesOf(text: string): Clause[] {
  const out: Clause[] = []; let from = 0;
  // "Child A, Child B and Child C ran": one clause with three who do it.
  for (const m of text.matchAll(CUT)) { const rest = text.slice(m.index + m[0].length); if (new RegExp(`${LABEL}$`, 'u').test(text.slice(0, m.index)) && new RegExp(`^(?:(?:and|aur|और)\\s+)?${LABEL}`, 'iu').test(rest) && !/[.!?।\n]/.test(m[0])) continue; if (m.index > from) out.push({ from, to: m.index }); from = m.index + m[0].length; }
  if (from < text.length) out.push({ from, to: text.length }); return out;
}
/** The whole parts of the sentence that a quote touches. */
export function around(text: string, from: number, to: number): string { const hit = clausesOf(text).filter(c => c.from < to && from < c.to); return hit.length ? text.slice(hit[0].from, hit[hit.length - 1].to) : text; }

const DET = 'the|a|an|another|one|some|his|her|their|my|our|that|this|every|all|both|other|new|little|small|smallest|tall|big|older|younger|ek|doosr[aei]|dusr[aei]|chhot[aei]|bad[aei]|nay[aei]|एक|दूसर[ाीे]|छोट[ाीे]|बड़[ाीे]|नय[ाे]|नई';
const ONE_OTHER = `boys?|girls?|child|kid|friend|baby|ones?|student|classmate|${FAMILY}|some(?:one|body)|koi|kisi|ladk[aei]|bachch?[aei]|bachh?[aei]|dost|${HINDI_FAMILY}|कोई|किसी|लड़क[ाीे]|बच्च[ाीे]`, MANY = 'everyone|everybody|children|kids|students|others|the rest|rest|class|group|team|all|they|sab(?:ne|hi)?|bach?ch?h?on|dono|सब(?:ने|भी)?|बच्चों|दोनों';
const OTHER = new RegExp(`^(?:(?:${DET})\\s+)*(?:${ONE_OTHER})${END}(?!\\s*(?:ko|को|ka|ki|ke|का|की|के)${END})`, 'iu'), CROWDS = new RegExp(`^(?:(?:${DET}|of)\\s+)*(?:${MANY})${END}(?!\\s*(?:ko|को)${END})`, 'iu'), LAST_ONE = new RegExp(`^(?:(?:${DET})\\s+)+(?:one|ones)?(?=\\s*(?:ne|ने|was|is|did)${END})`, 'iu');
const NE = new RegExp(`${START}(${L}+)\\s+(?:ne|ने)${END}`, 'giu'), SELF = /^(?:main|maine|mai|hum|humne|aap|khud|un|us|is|in|jis|मैं|हम|आप|खुद|उस|इस|उन|इन|जिस)$/iu;
type Subject = { labels: string[]; /** One other person, or a name nobody listed. */ other: boolean; many: boolean; /** A small word that may be a name. */ perhaps: boolean };
function subjectOf(text: string, first: boolean): Subject {
  const bare = text.replace(FIRST, '').trim(), group = new RegExp(`^${LABEL}(?:${AND}${LABEL})*`, 'iu').exec(bare), given = !!group && new RegExp(`^${LABEL}\\s*(?:ko|को) (?:${L}+ ){0,3}(?:di|diya|diye|de diya|help|madad|दी|दिया|दिए|मदद)${END}`, 'iu').test(bare) /* "Child B ko di": it was given to them */, labels = group ? group[0].match(new RegExp(LABEL, 'gu')) ?? [] : [];
  // "Child A ke Child B ne", "Child A ko kunal ne": whoever stands before "ne" does it.
  const byNe = [...bare.matchAll(new RegExp(`((?:${LABEL}(?:${AND})?)+)\\s*(?:ne|ने)${END}`, 'giu'))].flatMap(m => m[1].match(new RegExp(LABEL, 'gu')) ?? []);
  const doers = [...bare.matchAll(NE)].filter(m => !/^[A-Z]{1,2}$/.test(m[1]) || !/Child $/.test(bare.slice(0, m.index))).map(m => m[1]).filter(w => !SELF.test(w)), all = new RegExp(`^(?:${MANY})$`, 'iu'), many = CROWDS.test(bare) || doers.some(d => all.test(d));
  if (byNe.length) return { labels: byNe, other: false, many: false, perhaps: false };
  if (labels.length) return { labels: given || doers.length ? [] : labels, other: doers.some(d => !all.test(d)), many, perhaps: false };
  if (many) return { labels, other: false, many, perhaps: false }; if (doers.length || OTHER.test(bare) || LAST_ONE.test(bare)) return { labels, other: true, many, perhaps: false };
  const [, word = '', next = ''] = new RegExp(`^(${L}{3,})(?:\\s+(${L}+))?`, 'u').exec(bare) ?? [], does = doesIt(next), free = !!word && !nobodysName(word) && !/(?:ed|ing|ly)$/i.test(word) && !/^Child$/.test(word), large = /^\p{Lu}/u.test(word);
  return { labels, other: free && large && (first ? does : true), many, perhaps: free && !large && (does || (!first && !!next && !nobodysName(next))) };
}
/** The coach, or what the coach means to do. */
const SPEAKER = new RegExp(`^(?:i|we|let|give|next|keep|try|ask|please|need|should|must|will|well done|main|maine|hum|humne|mujhe|humein|agli|मैं|मैंने|हम|हमने|मुझे|हमें|अगली)${END}`, 'iu');
/** Children who do something in these words. */
export const leads = (text: string, label: string): boolean => clausesOf(text).some((c, i) => subjectOf(text.slice(c.from, c.to), !i).labels.includes(label));
/** "Child A shared her crayons with Child B and Child C": B and C were only there, and need no line of their own (P314). Not when more is said of them: "with Child B, who was shy". */
export function onlyWith(text: string, label: string): boolean {
  const all = clausesOf(text).map((c, i) => subjectOf(text.slice(c.from, c.to), !i).labels).flat(); if (!all.length || all.includes(label)) return false;
  const x = `${label}(?![A-Za-z])`, bare = text.replace(new RegExp(`${START}with (?:${LABEL}${AND})*${x}(?:${AND}${LABEL})*(?!\\s*,?\\s*(?:who|that|he|she|${DOES}))`, 'giu'), ''); return !new RegExp(x, 'u').test(bare);
}
/** "kunal aur Mira": whoever is joined to the name is a second person, also one nobody knows. */
const JOINED = new RegExp(`${START}(?:and|or|aur|ya|और|या) ${LABEL}|${LABEL} (?:and|or|aur|ya|और|या)${END}`, 'iu');
/** "Child A said the tall boy climbed", "for Child A the new boy climbed": another one does it. */
const SAYS = new RegExp(`(?<=${L}[^,.;!?।\\n]*\\s)(?:(?:the|a|an|another|this|that|one|naya|nayi|नया|नयी|नई)\\s+)(?:${L}+\\s+){0,2}?(?:${ONE_OTHER})\\s+(?:${DOES}|chadh[aei]|ruk[aei]|gir[aei]|bhag[aei]|khel[aei]|चढ़[ाीे]|रुक[ाीे]|भाग[ाीे]|खेल[ाीे])|(?:naya|nayi|नया|नयी|नई)\\s+(?:${ONE_OTHER})\\s+(?!(?:ko|को|ki|की|ke|के|ka|का)${END})`, 'iu');
/** "Child A saw the tall boy climb", "told us kunal climbed": who climbed is not certain. */
const SAW = new RegExp(`${LABEL} (?:saw|watched|noticed|heard|said|says|told|thinks|thought)${END}`, 'iu');
/** `label` null: the words say "he" or "she" of a child named before them. */
export function standing(text: string, label: string | null): Standing {
  const clauses = clausesOf(text).map((c, i) => { const said = text.slice(c.from, c.to); return { said, ...subjectOf(said, !i) }; }), names = new Set(text.match(new RegExp(LABEL, 'gu')) ?? []);
  if (clauses.some(c => c.other) || SAYS.test(text)) return 'ask'; if (label === null) return names.size || clauses[0]?.many ? 'ask' : 'guess';
  const x = `${label}(?![A-Za-z])`, inside = new RegExp(x, 'u'); if (beside(x).test(text)) return 'ask';
  // Not in front: right where the coach speaks ("I gave Child A more time"), not where another does it ("Child B gave Child A a turn").
  // "... but confident with Child C", "and gave Child C a turn": whoever did the part before it goes on.
  const goesOn = (i: number) => i > 0 && !clauses[i].labels.length && !clauses[i].many && clauses.slice(0, i).some(c => c.labels.length > 0) && !SPEAKER.test(clauses[i].said.replace(FIRST, ''));
  if (!clauses.some(c => c.labels.includes(label)) && clauses.some((c, i) => inside.test(c.said) && (c.labels.length > 0 || c.many || c.perhaps || goesOn(i)))) return 'ask';
  return names.size > 1 || ANOTHER.test(text) || JOINED.test(text) || clauses.some(c => c.many || c.perhaps) || SAW.test(text) ? 'guess' : 'sure';
}
