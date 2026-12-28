// Is the named child the one these words are about? (P314, 28 Dec 2026.) "The child behind Rehan fell", "Rehan's mother was crying", "Everyone except Rehan" name him and mean somebody else.
// Reads words in which every name is a label ("Child A"). Used by the server (material.ts) and by the phone's fixed rules (src/v6/review/sort.ts).
import { doesIt, nobodysName } from './names.ts';

/** `sure`: the child does it, and nobody else is spoken of. `guess`: the child does it, and others are there, also "he" or "she". `ask`: somebody else does it, or may. */
export type Standing = 'sure' | 'guess' | 'ask';
const L = '[\\p{L}\\p{M}]', END = `(?!${L})`, START = `(?<!${L})`, LABEL = 'Child [A-Z]{1,2}(?![A-Za-z])', AND = `(?:\\s*,\\s*(?:and\\s+)?|\\s+(?:and|aur|और|&)\\s+)`;
/** Somebody else may be meant: "he", "usne", or a new part of the sentence that begins with "her". "His left foot" alone is no doubt, nor "helped a friend": who does something is read below. */
const ANOTHER = /(?<![\p{L}\p{M}])(?:s?he|they|him|them|usne|uska|uski|uske|usko|use|usse|isne|iska|iski|iske|isko|ise|inko|inka|unko|unka|unki|unke|unhe|unhen|unhone|inhone|woh|wo|vo|उसने|उसका|उसकी|उसके|उसको|उसे|उससे|इसने|इसका|इसकी|इसके|इसको|इसे|इनको|उनको|उनका|उनकी|उनके|उन्हें|उन्होंने|इन्होंने|वह|वो)(?![\p{L}\p{M}])|(?:^|[,;:.!?]\s*|(?<![\p{L}\p{M}])(?:and|but|then|so|while|when|because|aur|phir|और|फिर)\s+)(?:his|her|their|hers)(?![\p{L}\p{M}])/imu;
const FAMILY = 'mothers?|fathers?|moms?|mums?|mumm?(?:y|a)|mommy|dad|daddy|papa|parents?|sisters?|brothers?|siblings?|cousins?|friends?|partners?|grand\\w+|granny|aunt\\w*|uncle|nanny|family|twin|classmates?|neighbou?rs?|teacher|nani|nana|dadi|dada|didi|bhai\\w*|behen|helper|tutor|trainer|driver|maid|nurse|ayah', CROWD = 'team|group', CALLED = 'sir|didi|bhaiya|uncle|aunty|aunt|madam|mam|ma[\'’]am|teacher|coach';
const HINDI_FAMILY = 'mumm?y|maa|mata|papa|pita\\w*|behen|bahan|didi|bhai\\w*|dost|dadi|dada|nani|nana|chacha|chachi|mama|mami|mausi|bua|parents?|friends?|partner|team|group|मम्मी|माँ|मां|माता|पापा|पिता(?:जी)?|बहन|दीदी|भाई|भैया|दोस्त|दादी|दादा|नानी|नाना|चाचा|चाची|मामा|मामी|मौसी|बुआ|टीम|ग्रुप';
const PLACE = `liye|tarah|jais[aei]|लिए|लिये|तरह|जैस[ाीे]|peeche|pichhe|pich[eh]e|saa?mne|aage|bagal|baad|pehle|pahle|siwa\\w*|siva\\w*|ala[wv]a|jagah|bina|badle|(?:paas|saath|side) (?:wal|vaal|baith)${L}*|पीछे|सामने|आगे|बगल|बाद|पहले|सिवा(?:य|ए)?|अलावा|जगह|बिना|बदले|(?:पास|साथ|बगल) (?:वाल|बैठ)${L}*`;
const BEFORE = `like|compared to|(?:the )?same as|for|it (?:was|is)|behind|beside|besides|next to|near|around|in front of|opposite|ahead of|except(?: for)?|apart from|other than|without|unlike|instead of|in (?:the )?place of|rather than|not|nor|than|or|ya|या|coach|teacher|mr\\.?|mrs\\.?|ms\\.?|sir|madam|uncle|aunty`;
const DOES = `(?:was|is|did|had|has|got|ran|came|went|sat|stood|made|took|said|felt|kept|${L}+ed)${END}`;
/** The words name the child and speak of somebody else. */
const beside = (x: string) => new RegExp(`${START}(?:${BEFORE}|(?:after|before)(?=\\s+${x}(?!\\s+${DOES})))\\s+${x}|${x}['’]s (?:${L}+ ){0,2}(?:${FAMILY}|${CROWD})${END}|${x} (?:${CROWD}|${CALLED})${END}|${x}\\s*(?:ki|ka|ke|की|का|के) (?:${L}+ )?(?:${HINDI_FAMILY}|${PLACE})${END}|${x}\\s*(?:ko|को) (?:chh?od|छोड)|${x}\\s*(?:ko|को) (?:dekh|देख)|${x}\\s*(?:jais[aei]|जैस[ाीे])${END}|${x}\\s*(?:se|से) (?:zy?[au]a?da|jyada|tez|acch?[aei]|behtar|kam|aage|pehle|bada|badi|ज़्यादा|ज्यादा|तेज़|तेज|अच्छ[ाीे]|बेहतर|कम|आगे|पहले|बड़[ाीे])${END}|${x}[\\s,.-]+(?:i mean|sorry|matlab|मतलब|no,|nahi,)|${x}\\s*(?:nahin?|नहीं)\\s*,|${x}\\s*[/(]\\s*${L}|[/(]\\s*${x}|${x} (?:or|ya|या)${END}`, 'iu');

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
/** "kunal aur Mira": whoever is joined to the name is a second person, also one nobody knows. */
const JOINED = new RegExp(`${START}(?:and|or|with|aur|ya|और|या) ${LABEL}|${LABEL} (?:and|or|aur|ya|और|या)${END}`, 'iu');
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
