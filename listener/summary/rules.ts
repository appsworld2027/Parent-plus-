// The fixed rules: what one piece of speech is, for whom, and why not. A piece that nobody can place is told, never guessed (docs/product/class-listener/ORDER.md, 3).
import { forbidden, safetyOf } from '../../supabase/functions/_shared/review/safe.ts';
import type { ClassInfo, Important } from '../core/types';
import { any, atSomebody, happenedTo, harmIn, nobodyDid, WET } from './harm';
import { sourceOf, type Piece } from './pieces';
import { plain, same } from './words';

const NOUN = 'job|work|try|effort|balance|jump|jumping|roll|rolling|cartwheel|handstand|headstand|hold|catch|throw|kick|pass|shot|step|steps|form|shape|control|landing|posture|position|pose|stretch|stretching|movement|move|one|start|listening|focus|dance|dancing|running|run|skipping|bowling|batting|serve|swimming|kicking|hopping|spin|turn|split|splits|bridge|plank|squat|climbing|teamwork|rhythm|helping|sharing|stamina|energy|attitude|attempt|walk|walking|hop|somersault|serving|passing|catching|throwing|swing|glide|sketch|drawing|colouring|singing';
/** Praise. "Good" alone is not: "good morning", "good, next". "Accha" alone is a filler. */
const PRAISE = any(`(?:very|so|really|quite|pretty|too|was|is|are|were|looks|look|looking|bahut|itna|that) (?:very |much )?(?:good|nice|great|neat|strong|smart|beautiful|lovely|clever|cool|brave|confident|focused|careful|patient|kind|helpful|steady|smooth)
|(?:good|nice|great|excellent|super|superb|fantastic|wonderful|lovely|amazing|brilliant|perfect|beautiful|neat|awesome|clean|strong|brave|smart|impressive|confident|clever|fabulous) (?:@|${NOUN})|@ (?:good|nice|great)|(?:well|nicely|beautifully|perfectly) (?:done|balanced|held|played|tried)|(?:did|doing|does|done|do|went|goes|going|worked|played|balanced|listened|jumped|held|landed|very|so) (?:\\S+ ){0,3}?(?:well|nicely|beautifully|perfectly|brilliantly|bravely|excellently)
|excellent|superb|fantastic|wonderful|awesome|amazing|brilliant|perfect|fabulous|impressive|super|proud of|well done|kya baat hai|keep it up|good going|much better|getting better|so much better
|(?:i|we) (?:really )?(?:like|liked|love|loved)|shabash|badhiya|kamaal|zabardast|wah|wow @|@ wow|mast|bahut (?:accha|acchi|acche|badhiya|sahi|sundar)|(?:bilkul|ekdum) (?:sahi|theek|perfect)|sahi kiya|(?:accha|acchi|acche) (?:kiya|kari|kar|karte|laga|${NOUN}|tha|hai|raha|rahi)`);
const EFFORT = any(`mehnat|koshish (?:ki|kari|kar|kiya)|(?:tried|tries|trying) (?:\\S+ )?(?:hard|best|again)|(?:her|his|your|their) best|worked (?:\\S+ ){0,2}?hard|(?:is|was|are|were|you) (?:\\S+ )?(?:improving|improved|focused|focusing|patient|brave|confident)|improved|improvement|sudhar|himmat (?:ki|dikhayi|se)|listened|helped|shared|encouraged|bravely|patiently|confidently|dhyan se (?:suna|suni|kiya|dekha)|madad (?:ki|kari|kiya)|(?:did|got) it|kar (?:liya|diya|dikhaya)`);
const BODY = 'head|chin|neck|shoulder|shoulders|arm|arms|elbow|elbows|wrist|wrists|hand|hands|palm|palms|finger|fingers|back|tummy|core|hip|hips|waist|leg|legs|thigh|thighs|knee|knees|ankle|ankles|foot|feet|toe|toes|heel|heels|body|ghutna|haath|paer|kamar|peeth|kandhe|sar|gardan|pet|panje|kohni|ungli|aankh|saans|tang|jaangh|eyes';
const TECHNIQUE = any(`(?:bend|straighten|straight|lift|raise|lower|tuck|squeeze|point|push|pull|stretch|reach|swing|lean|balance|land|kick|keep|hold|roll|jump|twist|turn|spread|open|close|tighten|relax|breathe|focus|concentrate|slowly|slow down|gently|higher|lower|faster|slower|softly|carefully|look (?:up|down|forward|ahead|straight)|try again|once more|one more time|again|do it again|practise|practice|control|step)
|modo|modna|seedha|seedhe|seedhi|uthana|jhuko|jhukao|dabao|ghumao|ghumo|kudo|kudna|kheencho|failao|badhao|tikao|sambhalo|dheere|aaram se|jor se|phir se|dobara|ek baar aur|dhyan (?:do|se|rakho)|(?:upar|neeche|aage|saamne|seedha) dekho|(?:upar|neeche|aage|peeche|saamne|kholo|band|gol) (?:karo|rakho|uthao|lao|le)|pakdo|saans (?:lo|chhodo)`);
const PART = any(BODY);
const HARDSHIP = any(`(?:finding|finds|found|find) (?:it|this|that)? ?(?:\\S+ )?(?:hard|difficult|tricky|tough)|struggling|struggled|struggles|mushkil|kathin|needs? (?:\\S+ )?(?:practice|help|work|time)|confused|nahi (?:ho|kar) (?:raha|rahi|paya|paa)|could not|couldnt`);
/** Said to a child, but nothing about what the child did. */
const NOT = 'not|no|never|nahi|mat|dont|doesnt|didnt|isnt|wasnt|cant|couldnt|wont|without|bina|arent|werent|nothing|less';
const NEGATED = any(`(?:${NOT}) (?:\\S+ ){0,3}?(?:good|well|great|nice|accha|acchi|acche|perfect|sahi|excellent|proud|brave|hard|better|improved|listened|helped|shared|focused|like|theek|badhiya)|(?:accha|acchi|acche|sahi|theek|mehnat|koshish|sudhar|badhiya|good|well|kar) (?:\\S+ ){0,2}?(?:nahi|not)|(?:bad|worse|poor|galat|wrong|galti)|(?:be|become|get|to be) (?:very |more |so )?(?:good|great|brave|strong|better)|(?:should|must|could|would|want|wants|chahiye|agar|if|when|jab|unless|warna) .*`);

const PERSONS = any('mummy|mother|mom|mum|papa|father|dad|daddy|brother|sister|bhaiya|didi|uncle|aunty|grandma|grandpa|parents?|family|teacher|teachers|madam|friend|friends|dost|partner|partners|baby|person|people|driver|sir|someone|somebody|koi|dusra|others?|another');
const EVERYONE = any('everyone|everybody|(?:all )?(?:children|kids|class|guys|students|champs)|all of (?:you|us|them)|you all|we all|all (?:did|were|are|have)|sab|sabne|sabko|sabka|bachche|(?:the )?whole class|(?:good job|well done|very good|nice|great|great job) class|class (?:did|was|is|ne|worked|listened)|team|hum sab|both teams|we (?:did|were|have done)|log');
const COMPARED = any(`than|best|worst|sabse|se (?:zyada|behtar|accha|acchi|acche|kam|tez)|zyada .* se|compared?|others|rest of|unlike|as \\S+ as|(?:number|no) (?:one|ek|1)|first (?:place|prize)|winner|won|jeet|marks?|points?|score|scored|out of|percent|rank|top (?:of|in)|jaise|like @|@ (?:ke )?(?:jaise|ki tarah)|ki tarah|champs?|star`);
/** The child is a place or an example here, and the words are about somebody else. */
const BESIDE = any(`(?:next to|beside|behind|near|in front of|with|from|to|at|by|like|except|not|no|without|copy|follow|ask|tell|show|watch|see|help|about|than|of|touch|after|before|between|around) @(?: (?:and|aur) @)*|@ (?:ko|ke|se|ki) (?:dekho|dekha|saath|paas|peeche|aage|jaise|tarah|baad|pehle|saamne|bagal|madad|help|bolo|batao|poocho|liye|bina|andar|upar)|@ (?:nahi|not|no|mat|ko|dekho|look|see|watch|hato)$|@ (?:nahi|bhi nahi)`);
/** Somebody else in the same words, without a name (CONTRACT.md, decision 20). */
export const OTHER_ONE = any('(?:the |that |this )?(?:second|first|third|last|next|other|big|small|little) (?:one|child|kid|boy|girl)|other|others|another|dusra|he|she|him|usne|usko|uska|isne|isko|iska|unhone|inhone|unko|unka');
/** "Did her best" holds nobody against another. */
const compared = (s: string) => COMPARED.test(s.replace(/(?<![^ ])(?:her|his|your|their|first) (?:best|time)(?![^ ])/g, '-'));
const LOOK = /(?<![^ ])(?:look|see|watch|dekho|dekha|dekhenge|suno)(?![^ ])/, LOOK_WAY = any('look (?:up|down|forward|ahead|straight|front|in front|at (?:the|your))|(?:upar|neeche|aage|saamne|seedha|peeche|haath|udhar|idhar|ko) dekho|dhyan se (?:dekho|suno|dekha|suna)');
const HIM = any('him|he|usko|usne|uska|isne|isko|iska|unhone|unka|unko|inhone|they|their|kisne|kisko|kaun|who'), HER = any('(?:to|for|with|at|like|of|help|tell|see|watch|ask) her|her (?:and|is|was|are|now|to|too|also|very)|.* her$');
const QUESTION = any('(?:did|do|does|are|is|was|were|have|has|can|could|will|would|shall|should) (?:you|she|he|@|anyone|everyone)|^(?:(?:@|accha|ok|okay|and|so) )*(?:do|does|are|is|was|were|have|has|can|could|will|would|shall|should) (?:we|they|it|this|that|i)|(?:^|@ )did (?:we|they|i)|^did (?:it|this|that)(?! (?:for|by|on|all|again|very|so|with|without|finally|now|today|well|nicely|perfectly|@)(?![^ ]))|kya|kyu|kaise|kaun|kahan|kab|why|where|what|which|who|how (?:many|much|do|did|is|are|was)');
const PRETEND = any('pretend|story|kahani|song|kavita|imagine|joke|dream|acting|act like|like a|jaise ek');
/** Wished, wanted or only thought of: nothing of it was done. */
export const WISH = any('if|agar|want|wants|wish|would|unless|warna|maybe|perhaps|should|might|jab|chahiye|will|kaash|karega|karoge|jayega|going to|gonna');
/** Sent somewhere or told to wait between the name and the praise: the praise may be anybody's. */
const SENT = '(?:wait|ruko|stop|sit(?! straight)|baitho|chup|quiet|jao|go|come|aao|utho|line|listen|hold on|one minute|ek minat)', APART = any(`@ (?:(?!@)\\S+ ){0,2}?${SENT}(?: .*)?|${SENT} @ .*`);
const PAST = any('yesterday|last (?:class|time|week|month|year)|pichli|pichle|kal');

/** What a piece says of its child: `praise`: only praise, the child, a skill, a movement or a part of the body; only that may stand in a message to the parents (CONTRACT.md, decision 19c). */
export type Said = { good: boolean; praise: boolean; weight: number };
export const praises = (s: string) => PRAISE.test(s);
/** An instruction to a child. */
export const instructs = (s: string) => TECHNIQUE.test(s);
/** Something was hard for the child or the class. */
export const troubles = (s: string) => HARDSHIP.test(s) || HARD.test(s);
const PRAISE_WORDS = new Set(`@ very really so good great nice excellent super superb fantastic wonderful lovely amazing brilliant perfect beautiful neat awesome well done did it with your the a and today aaj ne ka ki ke kiya kari hai tha bahut itna accha acchi acche badhiya shabash kamaal zabardast wah sundar mehnat koshish straight strong steady smooth nicely beautifully perfectly brilliantly seedha seedhe seedhi = ${NOUN.replaceAll('|', ' ')} ${BODY.replace(/\|(?:saans|aankh|eyes)/g, '').replaceAll('|', ' ')}`.split(' '));
/** The closed pattern of praise: every word is on the list above or in the name of a skill. */
function onlyPraise(s: string, activity: (s: string) => string[]): boolean { let left = ` ${s.replace(/(?<![^ ])(?:worked|tried) (?:(?:so|very|really) )*hard(?![^ ])/g, '=')} `; for (const a of activity(s)) left = left.replaceAll(` ${a} `, ' = '); return left.trim().split(' ').every(w => PRAISE_WORDS.has(w)); }
/** What this piece says of its one child, or null: nothing, or nobody can say whom it is about. */
export function aboutChild(p: Piece, activity: (s: string) => string[]): Said | null {
  const { s } = p, filler = s.replace(/^accha (?=@|#)/, ''), tech = s.replace(/(?<![^ ])(?:your|my|her|his|whose|next|@) (?:turn|try|one)(?![^ ])/g, '-');
  const praise = PRAISE.test(filler), effort = EFFORT.test(filler), part = PART.test(s), fix = TECHNIQUE.test(tech) || (part && !/(?<![^ ])(?:give|wash|show|clap)(?![^ ])/.test(s)), hard = HARDSHIP.test(s);
  if ((!praise && !effort && !fix && !hard) || !single(p) || p.u.voice === 'other') return null;
  if (compared(s) || forbidden(sourceOf(p).quote)) return null; if (p.question || QUESTION.test(s) || PRETEND.test(s)) return null;
  // One word that nobody knows, where a person may stand: at either end, beside the child, beside the praise.
  const row = p.tokens.map(t => t.c); if (row.some((c, i) => c === '#' && (i === 0 || i === row.length - 1 || [row[i - 1], row[i + 1]].some(x => x === '@' || x === '#' || /^(?:and|aur|ne|ko|good|well|done|nice|great|job|accha|acchi|acche|shabash|very|bahut|excellent|super|is|was|ka|ki|ke|hai)$/.test(x))))) return null;
  if (PERSONS.test(s) || EVERYONE.test(s) || BESIDE.test(s) || OTHER_ONE.test(s) || HIM.test(s) || HER.test(s) || (LOOK.test(s) && !LOOK_WAY.test(s))) return null;
  // "mira's ...": her knees and her balance are hers, everything else of hers is somebody or something else.
  const of = /@ (?:ka|ki|ke) (\S+)(?: (\S+))?/.exec(s); if (of && ![of[1], of[2]].some(w => w && (new RegExp(`^(?:${BODY}|${NOUN})$`).test(w)))) return null;
  if (PAST.test(s)) return null; if (harmIn(s, p.kids.length).kind) return null;
  if ((praise || effort) && !fix && !hard && WISH.test(s)) return null;
  const apart = APART.exec(filler); if (apart && (praise || effort) && !PRAISE.test(filler.slice(0, filler.indexOf('@') + 1)) && !PRAISE.test(filler.slice(filler.indexOf('@'), filler.indexOf('@') + apart[0].search(any(SENT))).trim())) return null;
  const negated = NEGATED.test(s) || WISH.test(s), good = (praise || effort) && !negated;
  // Praise far away from the name may be anybody's.
  if (good && p.tokens.length > 10) { const at = p.tokens.findIndex(t => t.kid !== null), near = p.tokens.slice(Math.max(0, at - 6), at + 9).map(t => t.c).join(' '); if (!PRAISE.test(near) && !EFFORT.test(near)) return null; }
  const more = new RegExp(`(?<![^ ])(?:${NOUN.replace('job|', '').replace('one|', '')}|${BODY})(?![^ ])`).test(s); return { good, praise: good && (praise || /(?<![^ ])(?:mehnat|koshish|hard)(?![^ ])/.test(s)) && onlyPraise(s, activity), weight: (good ? 3 : 2) + (more ? 2 : 0) + (effort && !negated ? 2 : 0) };
}

// ---- Moments ----
const WARNING = any(`(?:mat|dont|not|never|nahi) .*|if|agar|warna|otherwise|jaoge|giroge|jayega|jayenge|will|may|might|careful|carefully|sambhal|almost|nearly|bach|so that|taaki`), GOODS = any('ball|gend|bottle|bag|shoes?|joote|book|pencil|rope|rassi|hoop|cone|cones|chair|box|bat|racket|cap|phone|toy|kitab|crayons?|paper'), FEIGNED = any('pretend|imagine|act like|acting|dream'), TALE = any('story|kahani|song|kavita|joke');
const HAZARD: [string, RegExp][] = [
  ['wet', any('(?:floor|ground|farsh|zameen|mat|mats|jagah|grass) (?:is |are |bahut |hai |abhi |still |very ){0,3}(?:wet|slippery|geela|phisal)|slippery|(?:wet|geela) (?:floor|ground|farsh|zameen|mat|mats)|' + WET)],
  ['run', any('(?:stop|no|dont|not|never) (?:\\S+ )?(?:running|run)(?! (?:track|race|game))|(?:bhago|daudo|bhagna|daudna) mat|mat (?:bhago|daudo|bhagna|daudna)|(?:bhagna|daudna|bhago) (?:nahi|band)')],
  ['mat', any('(?:mat|matta|chatai|line) (?:ke|se) bahar|(?:off|outside) (?:the |of the )?(?:mat|mats|line)|stay on the mat|(?:edge|corner) of the (?:beam|stage|pool|mat)')],
  ['push', any('(?:dont|no|not|stop|never) (?:\\S+ )?(?:push|pushing|hit|hitting|kicking each|fight|fighting|biting|pull|pulling)|dhakka')],
  ['care', any('(?:careful|sambhal|carefully|dhyan se) .*(?:gir|fall|hurt|chot|slip|phisal|hit|edge|sharp|wall|door)|dangerous|not safe|unsafe|khatarnaak')],
  ['climb', any('(?:is|got|are) stuck|(?:dont|not|never|no one|nobody|mat) (?:\\S+ )?(?:climb|climbing|chadho)|(?:climb|chadho) mat|without (?:me|coach|a mat|the mat)')],
  ['door', any('(?:dont|do not|nobody|not|no one) (?:\\S+ )?(?:go|goes) (?:outside|out)|(?:where is|kahan hai) @ (?:gone|missing)|missing|kho gaya|(?:class|room|gate) (?:se|ke) bahar (?:chala|mat|gaya|gayi)|bahar mat jao')],
  ['ill', any('kaanch|broken glass|glass on|needle|smoke|inhaler|asthma|allergy|allergic|medicine|dawai|first aid|ambulance|fire|aag')],
];
const DONE = 'did|done|kiya|kari|kar liya|kar dikhaya|ho gaya|ho gayi|got|made|managed|completed|balanced|hua|hui|liya|jumped|landed|rolled|held|climbed|finished|caught';
const ONCE = any('(?:the |her |his |your |very )*first time|pehla baar|pehli baar|first ever|(?:her|his|your) first (?:\\S+ )?(?:cartwheel|handstand|headstand|roll|somersault|jump|split|splits|bridge|catch|goal|shot|dive|backbend|pullup|pushup)'), ALONE = any('(?:khud|khud se|akele|bina help|bina madad)(?: \\S+){0,4}? (?:kar liya|kiya|kar dikhaya|kari|liya)|(?:(?:all )?by (?:yourself|herself|himself)|(?:on|all on) (?:your|her|his) own|without (?:any |my )?help)|(?:khud|akele) (?:se )?(?:kiya|kar liya)'), AT_LAST = any(`(?:finally|aakhirkar|at last) (?:\\S+ ){0,3}?(?:${DONE})|(?:${DONE}) (?:\\S+ ){0,3}?(?:finally|aakhirkar|at last)`), HAS_DONE = any(DONE), TO_COME = any('will|would|lets|let us|karenge|karega|karoge|try|trying|next|agla|we|us|hum|everyone|everybody|sab|do|karo|can|should|when|if|agar|jab|tomorrow|kal|want|going to|gonna|chahiye|not|didnt|nahi|yesterday|last');

/** The child of these words, when nobody else can be meant. */
export function surelyOne(p: Piece): boolean { const { s } = p; return single(p) && !p.tokens.some(t => t.c === '#') && !PERSONS.test(s) && !EVERYONE.test(s) && !BESIDE.test(s.replace(/@ ko$/, '@')) && !HIM.test(s) && !(/@ (?:ka|ki|ke) (\S+)/.exec(s) && !new RegExp(`@ (?:ka|ki|ke) (?:${BODY})(?![^ ])`).test(s)); }
const single = (p: Piece) => p.kids.length === 1 && !p.mixed && !p.tokens.some(t => t.kid !== null && t.doubt);
export type Moment = { important: Important; /** What makes two of them the same. */ tag: string; kids: number[] };
/** Told whoever says it: a child may call that somebody fell. */
export function momentOf(p: Piece): Moment | null {
  const { s } = p, text = sourceOf(p).quote, own = harmIn(s, p.kids.length); if (!p.kids.length && (FEIGNED.test(s) || (TALE.test(s) && own.kind !== 'injury'))) return null;
  const harm = safetyOf(text), hazard = HAZARD.find(([, r]) => r.test(s)), warned = WARNING.test(s);
  // For one child only when nobody else can be meant, or when it plainly happened to the child; else it stays important, and nameless.
  const one = surelyOne(p), kids = one ? p.kids : [], hurt = one || (single(p) && happenedTo(s)) ? p.kids : [];
  if (own.kind === 'injury') return { important: 'injury', tag: 'injury', kids: hurt };
  if (hazard?.[0] === 'wet' || (hazard && !(own.kind === 'upset' && !warned))) return { important: 'safety', tag: hazard[0], kids: hazard[0] === 'push' ? [] : kids };
  if (own.kind === 'upset') return { important: 'upset', tag: 'upset', kids: hurt }; if (own.kind === 'warning') return { important: 'safety', tag: 'care', kids: [] };
  if (harm === 'injury') { if (own.cleared || /(?<![^ ])(?:fall|roll|twist)(?![^ ])/.test(s)) return null; return { important: warned ? 'safety' : 'injury', tag: warned ? 'care' : 'injury', kids: warned ? [] : hurt }; }
  if (harm === 'distress') return own.cleared ? null : { important: 'upset', tag: 'upset', kids: hurt };
  if (harm) { if (nobodyDid.test(s) || (GOODS.test(s) && !atSomebody.test(s) && p.kids.length + p.tokens.filter(t => t.c === '#').length < 2)) return null; return { important: 'safety', tag: 'push', kids: [] }; }
  if (hazard) return { important: 'safety', tag: hazard[0], kids: [] };
  if (p.question || QUESTION.test(s) || TO_COME.test(s.replace(/(?<![^ ])(?:managed|able|learned|learnt|got) to do(?![^ ])/, 'did')) || compared(s) || p.kids.length > 1 || p.mixed) return null;
  const did = HAS_DONE.test(s) || /(?<![^ ])(?:managed|learned|learnt) to(?![^ ])/.test(s);
  if ((ONCE.test(s) && did) || (ALONE.test(s) && did) || AT_LAST.test(s)) { const sure = p.u.voice !== 'other' && one; return { important: 'first-success', tag: 'first', kids: sure ? p.kids : [] }; }
  return null;
}

// ---- The class ----
const NEXT = any('next (?:class|time|week|lesson|session|month)|tomorrow|agla (?:baar|class|hafte|session)|kal (?:hum|ham|se|sab|ko|phir|aana|lana|class)|at home|ghar (?:pe|par|se|mein|ko)|for homework|homework|(?:bring|lana|laana) .*(?:next|kal|tomorrow)');
const HARD = any('(?:hard|difficult|tough|tricky|mushkil|kathin|confusing)|struggling|struggled|(?:sab|bachche|class|everyone|hum|kids|children|sabko|log)(?: \\S+){0,3}? (?:tired|thak|thaka|confused|bored)|nahi ho (?:raha|rahi|paya)|(?:nobody|no one) could|could not do|couldnt do'), HARD_NOT = any('(?:work|works|worked|working|try|tried|trying|push|kick|hit|practise|practised|throw|so|thinking|think|train) (?:\\S+ )?hard|not (?:\\S+ )?(?:hard|difficult|tough)|mushkil nahi|kathin nahi|hard work|harder');
const ACTIVITY = 'warm up|warmup|cool down|cooldown|stretch|stretching|stretches|cartwheel|cartwheels|handstand|handstands|headstand|balance|balance beam|beam|forward roll|backward roll|roll|rolls|somersault|jump|jumps|jumping|skipping|rassi|relay|race|game|games|khel|yoga|dance|naach|obstacle course|kick|kicks|kicking|catch|catching|throw|throwing|pass|passing|dribble|dribbling|bowling|batting|fielding|serve|serving|swimming|floating|kicks|drill|drills|exercise|exercises|squats|plank|planks|bridge|splits|split|hop|hopping|hopscotch|march|marching|run|running|vault|circuit|routine|song|story|kahani|drawing|sketch|sketching|colouring|painting|shading|chess|opening|scales|scale|crawl|crawling|climbing|breathing|meditation|pushups|pyramid|spin|spins|spinning|lunges|frog jumps|star jumps|tag|steps|shapes|test|competition|show';
const SAYS_DO = any(`lets|let us|(?:we|class|everyone|everybody) (?:will|are|have|did|practised|practiced|learned|learnt|started|finished|do|all)|(?:we are |were |we were )?going to|today|aaj|now|ab|abhi|hum|karenge|seekhenge|kudenge|khelenge|naachenge|time for|start|shuru|begin|first|pehle|practise|practising|we`), DO_NOT = any(`(?:${NOT})`);
export type ClassPart = 'done' | 'worked' | 'hard' | 'next';
export function skillsOf(info: Pick<ClassInfo, 'plan' | 'skills'>): string[] { return [...new Set([...info.skills, ...info.plan.split(/[,;.\n]+/)].map(t => (t.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map(same).join(' ')).filter(t => t.length > 2 && t.split(' ').length <= 4))]; }
export const activityIn = (skills: string[]) => { const r = new RegExp(`(?<![^ ])(?:${[...skills.map(s => s.replace(/[^\p{L}\p{M}\p{N} ]/gu, '')), ACTIVITY].join('|')})(?![^ ])`, 'g'); return (s: string): string[] => [...new Set(s.match(r) ?? [])]; };
/** What a piece without a child says of the class. A plan may name one child: then it is that child's. */
export function aboutClass(p: Piece, activity: (s: string) => string[]): ClassPart | null {
  const { s } = p; if (p.u.voice === 'other' || p.question || compared(s) || PRETEND.test(s) || forbidden(sourceOf(p).quote)) return null; const asks = QUESTION.test(s);
  if (NEXT.test(s) && p.tokens.length > 3 && !asks && p.kids.length < 2 && !(p.kids.length && (p.mixed || BESIDE.test(s) || p.tokens.some(t => t.c === '#' || (t.kid !== null && t.doubt))))) return 'next';
  if (p.kids.length || asks) return null; const what = activity(s), all = EVERYONE.test(s);
  if (/(?<![^ ])(?:except|sivay|chhod|only|sirf|he|she|him|her|usne|usko)(?![^ ])/.test(s) || /^#|# (?:ne|ko|was|is|did)(?![^ ])/.test(s) || PERSONS.test(s) || PAST.test(s)) return null;
  if (HARD.test(s) && !HARD_NOT.test(s) && (all || what.length > 0 || /^(?:this|that|it|yeh|woh)(?![^ ])/.test(s))) return 'hard';
  const theirs = /(?<![^ ])(?:i|my|me|mine|maine|mera|mujhe|you|your|yours|tum|tumne|tera|tumhara)(?![^ ])/.test(s);
  if ((PRAISE.test(s) || (all && (EFFORT.test(s) || /(?<![^ ])(?:enjoyed|had (?:\S+ ){0,2}fun|(?:maza|maze) (?:aaya|kiya|aa))(?![^ ])/.test(s)))) && !NEGATED.test(s) && (all || (!theirs && (what.length > 0 && /(?<![^ ])(?:went|was|were|gaya|raha|hua|hui)(?![^ ])/.test(s))))) return 'worked';
  if (what.length && !DO_NOT.test(s) && !/(?<![^ ])(?:if|agar|when|jab|want|would|could|maybe)(?![^ ])/.test(s) && (SAYS_DO.test(s) || all)) return 'done'; return null;
}

// ---- Nothing heard ----
const ROLL_CALL = /^(?:@|#|is|are|am|here|there|present|absent|hai|ho|hoon|kya|kahan|where|yes|no|haan|nahi|ji|hello|hi|hey|bye|good|morning|evening|afternoon|ok|okay|accha|and|aur|who|you|madam|sir|coach|roll|call|today|aaj|not|ready|aaya|aayi|aaye|come|came|has|have|did|the|name|names|naam|next|now|ab|abhi|then|phir|tum|aap|on|leave|chutti|pe|late|in|class|thank|thanks|sorry|theek|bhi|ka|ki|ke|to|na|one|two|three|four|five|six|ek|do|teen|char|paanch)$/;
/** Only called by name: nothing was heard about the child (CONTRACT.md, decision 15). "zoya come here" is said to Zoya. */
export const onlyCalled = (p: Piece) => p.tokens.every(t => ROLL_CALL.test(t.c) && !(t.c === '#' && DEED.test(plain(p.u.words[t.at].text)))) && !/(?<![^ ])come here(?![^ ])|(?:very|did|is|was|so|looking) good(?! (?:morning|evening|afternoon))|good @|@ good$/.test(p.s);
/** An unknown word that ends like a deed ("sneezed", "yawning") is no other name in a roll call, beside the names that end so. */
const DEED = /^(?!(?:ahmm?ed|hamm?ed|m[ou]hamm?ed|sayy?ed|syed|zayy?ed|java?ed|naved|\w*eed|fred|jared|ted|ned)$)[a-z]{2,}(?:ed|ing)$/;
/** The closed list: sentences that only run the class, and nothing else in them (CONTRACT.md, decision 19e). They alone are shown nowhere. A sentence that could also be said beside somebody who is not well ("get up", "stop", "wait", "come quickly") is not here. */
const RUNS = new Set(`come here|line up|make a line|in line|line banao|line mein aao|line mein khade ho jao|sit down|baitho|baith jao|stand in a line|ready|get ready|are you ready|taiyar|ready ho jao|start|lets start|lets go|lets begin|shuru karo|shuru|go|next|next one|one by one|ek ek karke|listen|listen to me|suno|be quiet|quiet|chup|shaant|shor mat karo|no talking|water break|take a water break|paani peelo|paani pi lo|break time|good morning|good afternoon|good evening|hello|hi|bye|bye bye|see you|see you tomorrow|see you next class|thank you|thanks|welcome|roll call|attendance|idhar aao|yahan aao`.split('|').map(t => t.split(' ').map(same).join(' ')));
const TO_ALL = '(?:everyone|everybody|all|sab|sab log|class|children|kids|guys|bachche|please|ok|okay|accha|haan|yes|ji|now|ab|chalo|phir|and|aur|so|then)', EDGES = new RegExp(`^(?:${TO_ALL} )+|(?: ${TO_ALL})+$`, 'g'), NOTHING = new RegExp(`^(?!.*please)${TO_ALL}(?: ${TO_ALL})*$`), COUNTED = /^(?:(?:one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|paanch|chhe|saat|aath|nau|das|and|\p{Nd}{1,2})(?: |$))+$/u;
/** Calling a name, and whether somebody is there. */
const CALLED = /^(?:(?:is|and|aur|ok|okay|next|good morning|hello|hi) )*@(?: (?:@|and|aur|here|present|yes|haan|ji|good morning))*$/;
export const onlyRuns = (p: Piece): boolean => { const { s } = p; if (p.tokens.some(t => t.doubt || t.c === '#')) return false; return CALLED.test(s) || COUNTED.test(s) || NOTHING.test(s) || RUNS.has(s) || RUNS.has(s.replace(EDGES, '')); };
