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
/** What a child has: body, voice, moves, work and tools, and every word of what the courses look at (`observe`). Behind "Rehan's" and "Rehan ki" these are the child's own; a person is asked, and a word nobody knows is a marked guess (P314 and P358, 28 Dec 2026). Never a word for a person here. */
const THING = `listening to instructions|eye on the shuttle|choosing (?:a shot|where to hit)|trying again|care with (?:materials|tools)|self-checking|${L}{2,}(?<!s[iy]bl|darl|\\bk)ing|confidence|focus|balance|(?:body|self|ball|racket|bat|line|finger|pressure|breath|water|space|shape|pitch|safety|spatial|rule|number|colou?r|story|sound|pattern|letter|pencil)[ -]?(?:control|position|awareness|safety|confidence|sense|use|structure|recognition|knowledge|size|grip|flow)?|control|points?|teamwork|footwork|coordination|posture|patience|technique|expression|awareness|vocabulary|rhythm|imagination|play|eyes?|effort|calmness|calculation|swing|beat|overhead|action|participation|organi[sz]ation|grip|arms?|voice|strength|structure|knowledge|recall|memory|formation|reasons|enjoyment|curiosity|creativity|composition|choice|sportsmanship|serve|resilience|accuracy|observation|legibility|left-to-right|flow|independence|fluency|flexibility|estimation|dynamics|cooperation|care|use|`
  + `head|face|neck|shoulders?|elbows?|wrists?|hands?|fingers?|thumbs?|back|chest|hips?|legs?|knees?|ankles?|foot|feet|toes?|heels?|body|breath|smile|energy|mood|attention|concentration|behaviou?r|attitude|manners|listening|stamina|speed|pace|power|aim|shots?|kicks?|jumps?|rolls?|cartwheels?|handstands?|landings?|steps?|stance|turns?|goals?|touch|pass(?:es)?|throws?|catch(?:es)?|stretch(?:es)?|split|pose|dance|song|singing|notes?|scales?|strokes?|drawings?|paintings?|picture|colou?rs?|shad(?:e|es)|lines?|shapes?|craft|work|writing|handwriting|letters?|words?|sentences?|spellings?|sounds?|pronunciation|accent|answers?|questions?|ideas?|story|stories|poem|moves?|movements?|game|performance|progress|improvement|skills?|practice|start|finish|try|tries|attempts?|mistakes?|name|clothes|shoes?|dress|bag|bottle|book|notebook|racket|bat|ball|mat|pencil|brush|costume|homework|attendance|timing|form|shyness|fear|English|Hindi|reading|spelling|maths?`
  + `|haa?th\\w*|pair\\w*|paer|sir|sar|aankh\\w*|kamar|ghutn\\w*|kandh\\w*|ungli\\w*|awaa?z|dhyaa?n|mann|kadam|chaal|pakad|nishana|mehnat|himmat|energy|kaam|khel|naach|gaa?na|chitra|kahani|likhai|lik[h]?avat|padhai|jawa?b|sawaa?l|baari|bari|samajh|yaad\\w*|taal|sur|lay|suru?a[a]?t|koshish|raftaar|saans|naam|kapde|joot\\w*|kitaab|copy|हाथ\\S*|पैर\\S*|सिर|आँख\\S*|आंख\\S*|कमर|घुटन\\S*|कंध\\S*|उंगली|आवाज़|आवाज|ध्यान|मन|कदम|चाल|पकड़|निशाना|मेहनत|हिम्मत|काम|खेल|नाच|गाना|चित्र|कहानी|लिखाई|लिखावट|पढ़ाई|जवाब|सवाल|बारी|समझ|याद|ताल|सुर|लय|शुरुआत|कोशिश|रफ़्तार|सांस|साँस|नाम|कपड़े|जूते|किताब|बैलेंस|बैलन्स|फोकस|जंप|जम्प|किक|शॉट|ड्रॉइंग|डांस|डान्स|स्टेप्?स?|ग्रिप|टर्न|एनर्जी|कॉन्फिडेंस`;
/** Before the thing: "Rehan's first two jumps", "Rehan ki nayi drawing". */
const WHICH = 'own|new|first|second|third|last|next|left|right|front|back|both|two|three|\\d+|big|small|long|short|high|low|soft|hard|good|great|better|best|fine|safe|steady|clean|clear|loud|strong|fair|starting|working|respect for|of|the|on|to|in|with|for|a|her|his|very|naya|nayi|naye|pehla|pehli|pehle|doosr\\w*|accha|acchi|acche|dono|baa?y\\w+|daa?y\\w+|नया|नयी|नई|नए|पहला|पहली|पहले|दूसर\\S*|अच्छ\\S*|दोनों|बाय\\S*|दाय\\S*';
/** "Rehan's shy today": is. */
const IS_SO = 'shy|better|good|great|nervous|tired|happy|sad|calm|brave|confident|focused|ready|very|so|not|getting|still|back|here|absent|late|quick|slow|strong';
const OWN_FIRST = new RegExp(`^(?:(?:${WHICH})\\s+){0,4}(?:${THING}|${IS_SO})${END}`, 'iu');
/** A word for what a child has or does (balance, jump, dhyan): no person. */
const A_THING = new RegExp(`^(?:${THING})$`, 'iu');
export const isThing = (w: string): boolean => A_THING.test(w);
const PLACE = `liye|tarah|jais[aei]|लिए|लिये|तरह|जैस[ाीे]|peeche|pichhe|pich[eh]e|saa?mne|aage|bagal|baad|pehle|pahle|siwa\\w*|siva\\w*|ala[wv]a|jagah|bina|badle|(?:paas|saath|side) (?:wal|vaal|baith)${L}*|पीछे|सामने|आगे|बगल|बाद|पहले|सिवा(?:य|ए)?|अलावा|जगह|बिना|बदले|(?:पास|साथ|बगल) (?:वाल|बैठ)${L}*`;
/** Words for a person. "Sir" behind "ka" is the head, and "aayi", "aaya" and "आई" at the end are "came": those count only where they can be a person. */
const A_PERSON = new RegExp(`^(?:${FAMILY}|${HINDI_FAMILY}|team|group|pair|row|table|boys?|girls?|child|children|kids?|baby|babies|ones?|students?|coach(?:es)?|ma[’']?am|madam|miss|mate|pal|bud|buddy|buddies|bestie|captain|nephews?|nieces?|step(?:mother|father|brother|sister|mom|mum|mummy|dad|daddy|papa|son|daughter|child|children|siblings?|parents?|brothers|sisters)|god(?:mother|father|parents?)|guardians?|nan|gran|doctor|principal|boss|landlords?|landlady|cook|chef|fans?|visitors?|rivals?|opponents?|relatives?|husband|wife|servant|priest|saint|king|queen|prince|princess|hero|sakhi|sakha|sahel[aei]|saheliy\\p{L}+|yaar|tau|tai|tauji|taiji|kaka|kaki|jija|jiju|bhabhi|devar|nanad|sasur|saas|bhanj[aei]|bhatij[aei]|pados\\p{L}+|nau?kar\\p{L}*|chowkidar|malik|malkin|guru\\p{L}*|ustad|master\\p{L}*|bhaijaan|abb[au]|amm[aiu]|baba|bapu|ajoba|aaji|maush?i|maas[ia]|masi|atya|anna|akka|appa|thatha|paati|ammamma|nan[ui]|naani|daadi|parivaar|sathi|saathi|sangi|teacherji|टीचर\\S*|कोच|सर|मैडम|मैम|सहेल\\S*|सखी|यार|ताऊ\\S*|ताई|काका|काकी|जीजा|भाभी|पड़ोसी|पड़ोसन|गुरु\\S*|उस्ताद|मास्टर\\S*|अब्बू|अब्बा|अम्मी|अम्मा|बाबा|मासी|मौसा|साथी|डॉक्टर|ड्राइवर|नौकर|मालिक|परिवार|फ्रेंड|फ्रेंड्स|पार्टनर|बच्च[ाीे]|लड़क[ाीे]|जोड़ीदार|ट्रेनर|नर्स|अंकल|आंटी)$`, 'iu');
const BY_ENDING = /^\p{L}{2,}(?:er|or|ist|ists|ers|ors|mate|mates|man|men|woman|women|boy|girl|lady|wala|wali|wale)$/iu;
const NO_PERSON = new Set('better other others over after under never ever her together paper papers water number numbers finger fingers shoulder shoulders colour color colours colors letter letters answer answers marker sticker stickers poster posters power corner banner order timer rubber powder flower flowers header layer layers lower upper outer inner quarter temper manner manners character characters whisper laughter counter buffer cover river tower paper border ladder leather feather hammer error mirror floor door motor tremor monitor computer tracker trainers sneakers folder binder cracker sharpener eraser ruler slider hanger dinner supper butter sweater jumper pullover tiger spider lobster monster hamster summer winter human list twist wrist fist mist checklist'.split(' '));
const PHRASE_ENDS = /^(?:ne|ko|se|par|pe|mein|me|ने|को|से|पर|में|with|on|in|at|for|to|from|by|who|that|and|but|aur|और|today|aaj|आज)$/iu;
/** Sure needs a proof (P314, 28 Dec 2026): behind the thing stands nothing, or only these words up to one of STATE. "Dance wali", "dance star", "dance others" are somebody or something else: a marked guess. */
const HOW = `${IS_SO}|well|nice|nicely|neat|neatly|clean|clear|clearly|loud|soft|smooth|steady|high|low|long|short|straight|fast|weak|stronger|weaker|faster|slower|higher|cleaner|clearer|louder|softer|smoother|steadier|best|fine|safe|beautiful|excellent|perfect|amazing|wonderful|lovely|poor|improving|really|quite|much|a|bit|little|too|also|now|today|just|always|never|sometimes|first|bahut|bohot|thod[aei]|zyada|jyada|kaafi|bilkul|aur|bhi|aaj|ab|abhi|accha|acchi|acche|achha|achhi|achhe|acha|achi|ache|behtar|sundar|saaf|tez|dheer[ae]|dheema|sahi|galat|theek|thik|kamzor|mazboot|lamb[aei]|oonch[aei]|upar|neeche|seedh[aei]|kam|nahi|nahin|बहुत|थोड़[ाीे]|ज़्यादा|ज्यादा|काफी|काफ़ी|बिल्कुल|और|भी|आज|अब|अच्छ[ाीे]|बेहतर|सुंदर|सुन्दर|साफ|साफ़|तेज़|तेज|धीर[ाीे]|सही|गलत|ठीक|कमज़ोर|मज़बूत|लंब[ाीे]|ऊँच[ाीे]|ऊपर|नीचे|सीध[ाीे]|कम|नहीं`;
const A_WAY = new RegExp(`^(?:${HOW})$`, 'iu');
/** A word for how it was (calm, accha): no person. */
export const isWay = (w: string): boolean => A_WAY.test(w);
const STATE = 'was|is|were|are|has|had|looks?|looked|sounds?|sounded|improves?|improved|needs?|needed|got|gets|became|seems?|seemed|felt|stayed|went|worked|grew|came|but|tha|thi|the(?=\\s*$)|hai|hain|ho|hua|hui|hue|raha|rahi|rahe|laga|lagi|lage|gaya|gayi|gaye|aaya|aayi|aaye|badha|badhi|sudhra|sudhri|chahiye|lekin|था|थी|थे|है|हैं|हो|हुआ|हुई|हुए|रहा|रही|रहे|लगा|लगी|लगे|गया|गई|गयी|गए|आया|आई|आए|बढ़ा|बढ़ी|सुधरा|सुधरी|चाहिए|लेकिन';
const PLAIN_END = new RegExp(`^(?:\\s+(?:(?:of|to|the|and|aur|और|on|in|at|for|with|his|her)\\s+){0,3}(?:${THING})${END})*(?:\\s+(?:${HOW})${END})*\\s*(?:$|(?:${STATE})${END})`, 'iu');
/** `english`: behind 's. "Rehan ka sir" is his head, "baari aayi" is came: these are a person only in their place. */
const isPerson = (w: string, at: number, english: boolean): boolean => /^sir$/iu.test(w) ? english || at > 0 : /^(?:aa?i|aaya|आई|आया)$/iu.test(w) ? english || at === 0 : A_PERSON.test(w) || (BY_ENDING.test(w) && !NO_PERSON.has(w.toLowerCase()) && !doesIt(w));
/** What stands behind "Child A's", "Child A ki": the child's own, a person (also behind a thing: "dance teacher"), or a word nobody knows. */
function belongs(text: string, x: string): Standing {
  let all: Standing = 'sure';
  for (const m of text.matchAll(new RegExp(`${x}(?:(['’]s)|\\s*(?:ki|ka|ke|की|का|के))\\s+([^,.;:!?।\\n]*)`, 'giu'))) {
    const words = m[2].split(/\s+/).filter(Boolean).slice(0, 5), end = words.findIndex((w, i) => i > 0 && (doesIt(w) || PHRASE_ENDS.test(w)));
    if ((end < 0 ? words : words.slice(0, end)).some((w, i) => isPerson(w.replace(/['’]s$/u, ''), i, !!m[1]))) return 'ask';
    const own = OWN_FIRST.exec(m[2]); if (words.length && !(own && PLAIN_END.test(m[2].slice(own[0].length).trimEnd()))) all = 'guess';
  }
  return all;
}
/** The words name the child and speak of somebody else. */
const beside = (x: string) => new RegExp(`${START}(?:${BEFORE}|(?:after|before)(?=\\s+${x}(?!\\s+${DOES})))\\s+${x}|${x} (?:team|group|${CALLED})${END}|${x}\\s*(?:ki|ka|ke|की|का|के) (?:${PLACE})${END}|${x}\\s*(?:ko|को) (?:chh?od|छोड)|${x}\\s*(?:ko|को) (?:dekh|देख)|${x}\\s*(?:jais[aei]|जैस[ाीे])${END}|${x}\\s*(?:se|से) (?:zy?[au]a?da|jyada|tez|acch?[aei]|behtar|kam|aage|pehle|bada|badi|ज़्यादा|ज्यादा|तेज़|तेज|अच्छ[ाीे]|बेहतर|कम|आगे|पहले|बड़[ाीे])${END}|${x}[\\s,.-]+(?:i mean|sorry|matlab|मतलब|no,|nahi,)|${x}\\s*(?:nahin?|नहीं)\\s*,|${x}\\s*[/(]\\s*${L}|[/(]\\s*${x}|${x} (?:or|ya|या)${END}`, 'iu');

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
/** Two children in one part, neither joined ("A and B") nor one the object of the other ("helped B", "B ko"): nobody can say what belongs to whom. "Diya ran fast Rehan also sang well." */
const TO = new RegExp(`${START}(?:with|to|for|from|at|by|near|beside|behind|around|of|than|like|as|that|if|how|help(?:ed|s|ing)?|gave|give|giving|taught|told|asked|saw|watched|let|showed|thanked|called|said|says|thinks|thought|noticed|heard|felt|ki|कि)\\s+$|^\\s*(?:ki|ka|ke|ko|की|का|के|को)\\s+(?:\\S+\\s+)?$`, 'iu'), IS_TO = /^\s*(?:ko|ke|ka|ki|se|को|के|का|की|से)(?![\p{L}\p{M}])/iu;
export function tangled(text: string): boolean {
  return clausesOf(text).some(c => {
    const said = text.slice(c.from, c.to), all = [...said.matchAll(new RegExp(LABEL, 'gu'))], ends = (i: number) => all[i].index + all[i][0].length;
    return all.some((m, i) => { if (!i) return false; const between = said.slice(ends(i - 1), m.index); return /\S/.test(between) && !new RegExp(`^${AND}$`, 'iu').test(between) && !/^\s*(?:or|ya|या|\/)\s*$/iu.test(between) && !TO.test(between) && !IS_TO.test(said.slice(ends(i))); });
  });
}
/** The only sentences in which two children stand and one is sure (P314, 28 Dec 2026): "shared, passed, gave something to or with B", "helped B", "played with B", and the same in Hindi, and nothing else behind it. Who does it; null for every other sentence. */
const GROUP = `${LABEL}(?:${AND}${LABEL})*`, SOME = '(?:(?:the|a|an|her|his|their|some|one|two)\\s+)?(?:(?!Child )\\p{L}+\\s+)', THEN = `(?:\\s+(?:(?:with|on|in|at|during)\\s+(?:the|a|her|his)\\s+\\p{L}+|today|again|nicely|well|a lot))?`;
const PLAIN = new RegExp(`^(?:(?:today|aaj|and|but|आज)\\s+)?(${GROUP})\\s+(?:(?:shared|passed|gave|handed|lent|showed)\\s+${SOME}?(?:to|with)\\s+${GROUP}|(?:gave|handed|lent|showed|passed)\\s+${GROUP}\\s+(?:the|a|an|her|his|some|one)\\s+\\p{L}+|helped\\s+${GROUP}|(?:played|worked|sang|danced|practi[sc]ed|shared)\\s+(?:nicely\\s+|well\\s+)?with\\s+${GROUP})${THEN}\\s*[.!।]*\\s*$`, 'iu');
const PLAIN_HINDI = new RegExp(`^(?:(?:aaj|aur|आज|और)\\s+)?(${GROUP})\\s+(?:(?:ne|ने)\\s+${GROUP}\\s+(?:(?:ki|की)\\s+(?:help|madad|मदद)\\s+(?:ki|की)|(?:ko|को)\\s+(?:${L}+\\s+)(?:di|diya|diye|दी|दिया|दिए)|(?:ke saath|के साथ)\\s+(?:${L}+\\s+)(?:share|शेयर)\\s+(?:ki|kiya|kiye|की|किया|किए))|(?:(?:ne|ने)\\s+)?${GROUP}\\s+(?:ke saath|के साथ)\\s+(?:khel[aei]|naach[aei]|खेल[ाीे]|नाच[ाीे]))\\s*[.!।]*\\s*$`, 'iu');
export function plainly(text: string): string[] | null { const m = PLAIN.exec(text.trim()) ?? PLAIN_HINDI.exec(text.trim()); return m && m[1].match(new RegExp(LABEL, 'gu')); }
/** A line made only of closed parts: "A was X", "A and B were X", "A X tha", each wholly of a listed name, one of these verbs and words of HOW, joined by "and" or "aur" (P314, 28 Dec 2026). One word outside, and it is null: the line keeps its marks. Else each child with the own words. */
const HOWS = `(?:\\s+(?!(?:aur|और)${END})(?:${HOW})${END})+`, PART = `${GROUP}(?:\\s+(?:was|were|is|are|looked|did|worked)${HOWS}|${HOWS}\\s+(?:tha|thi|the|hai|hain|था|थी|थे|है|हैं)${END})`;
const NEXT_PART = new RegExp(`^(?:\\s+(?:and|aur|और)\\s+)?(${PART})(?=\\s|$)`, 'iu');
/** Says nothing by itself: "was not", "bhi tha". */
const EMPTY = new RegExp(`^(?:not|too|also|now|today|just|a|bit|quite|very|so|really|much|always|never|sometimes|still|bhi|aaj|ab|abhi|nahi|nahin|bahut|bohot|zyada|jyada|bilkul|kaafi|भी|आज|अब|नहीं|बहुत|बिल्कुल|काफी|काफ़ी|was|were|is|are|looked|did|worked|tha|thi|the|hai|hain|था|थी|थे|है|हैं)$`, 'iu');
export function closed(text: string): Map<string, string> | null {
  let left = text.trim().replace(/[\s.!।]+$/, '').replace(/^(?:and|aur|और)\s+/iu, ''); const own = new Map<string, string>();
  while (left) {
    const m = NEXT_PART.exec(left); if (!m || (own.size > 0) !== /^\s/.test(m[0])) return null; const part = m[1], group = new RegExp(`^${GROUP}`, 'iu').exec(part)![0], all = group.match(new RegExp(LABEL, 'gu'))!; left = left.slice(m[0].length);
    if (part.slice(group.length).trim().split(/\s+/).every(w => EMPTY.test(w))) return null;
    for (const l of all) { if (own.has(l)) return null; own.set(l, all.length > 1 ? part.slice(group.length).trim().replace(/^(?:were|are)\s+/iu, '') : part); }
  }
  return own.size ? own : null;
}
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
  if (label !== null && plainly(text)?.includes(label)) return 'sure';
  const clauses = clausesOf(text).map((c, i) => { const said = text.slice(c.from, c.to); return { said, ...subjectOf(said, !i) }; }), names = new Set(text.match(new RegExp(LABEL, 'gu')) ?? []);
  if (clauses.some(c => c.other) || SAYS.test(text) || tangled(text)) return 'ask'; if (label === null) return names.size || clauses[0]?.many ? 'ask' : 'guess';
  const x = `${label}(?![A-Za-z])`, inside = new RegExp(x, 'u'); const own = belongs(text, x); if (own === 'ask' || beside(x).test(text)) return 'ask';
  // Not in front: right where the coach speaks ("I gave Child A more time"), not where another does it ("Child B gave Child A a turn").
  // "... but confident with Child C", "and gave Child C a turn": whoever did the part before it goes on.
  const goesOn = (i: number) => i > 0 && !clauses[i].labels.length && !clauses[i].many && clauses.slice(0, i).some(c => c.labels.length > 0) && !SPEAKER.test(clauses[i].said.replace(FIRST, ''));
  if (!clauses.some(c => c.labels.includes(label)) && clauses.some((c, i) => inside.test(c.said) && (c.labels.length > 0 || c.many || c.perhaps || goesOn(i)))) return 'ask';
  return own === 'guess' || names.size > 1 || ANOTHER.test(text) || JOINED.test(text) || clauses.some(c => c.many || c.perhaps) || SAW.test(text) ? 'guess' : 'sure';
}
