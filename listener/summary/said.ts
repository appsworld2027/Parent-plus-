// "Said about <child>": the exact, whole stretch in which one child of the list is named and nobody else can be meant; not called praise or fault. And what a whole stretch says of the class (docs/product/class-listener/CONTRACT.md, decision 23a and 23d).
import { forbidden } from '../../supabase/functions/_shared/review/safe.ts';
import { typed } from './guard';
import { any, harmIn } from './harm';
import { BODY, COME, declines, type Orders } from './order';
import { AT_ONCE, SILENCE, sourceOf, type Piece, type Stretch, type Token } from './pieces';
import { aboutClass, BESIDE, compared, EVERYONE, HER, HIM, instructs, momentOf, onlyCalled, onlyRuns, OTHER_ONE, PERSONS, praises, PRETEND, QUESTION, WISH, type ClassPart } from './rules';
import { isKnown, isWord, plain, same } from './words';

/** General words that are nobody's name, beside words.ts. They only judge what is shown on this phone: words.ts alone decides what may leave (decision 7). */
const WIDE = new Set(`ekdum solid textbook crisp superb brilliant touch touches strike goal goals tackle tackles score cone cones corner bottom flat wide narrow deep shallow glued knocked twice trying try tries tried whole both either neither plant inside outside middle side sides edge spread waiting wait seconds rounds round laps lap set sets row steady loose tight firm soft softer hard harder sharp smile smiling voice loud louder quietly speak breath weight pressure angle grip wrist guard stance punch punches block blocks blocking kata yell shout count counting beat beats rhythm tempo note notes tune string strings brush brushes paint colour colours shade shading outline paper pencil border bold light lighter dark darker thumb palm serve racket net shuttle bat bowl crease stump pad pads helmet gloves water shoes laces mat mats beam floor wall door window mirror finish finished finishing complete completed
kadak pakka pakki pakke dono poora poori poore aakhir tak wala wali wale waali waale jaldi jaldi tez dheere dheemi dheema zor se baari bari ginti gini taal laya aawaz awaaz saaf bhaav mudra aankhen aankh nazar deewar zameen kohni angootha angutha mutthi ungliyan ungli thoda thodi thode zyada kam itna itni itne kitna kitni jitna utna utni bilkul barabar seedha seedhi seedhe tedha tedhi upar neeche aage peeche andar bahar beech saamne side taraf jaisa jaise waise aise waisa aisa galat sahi theek khatam shuru phailao phaila chipkao chipka jode jodo rakhna rakhte rakhti rakhta lagana lagao lagta lagti lagte dabao dabana chhodo chhodna chhodi chhoda pakdo pakadna pakda khincho kheencho khinchna mod modo mudo ghoomo ghoom ghumo ghumana ghumao ghoomna ruko rukna ruke roka roko chalte chalna chalti chalta chalo gaya gayi gaye bhool bhoola bhooli jaata jaati jaate jata jati jate aata aati aate raha rahi rahe hoti hota hote hui hua hue kar karo karna karte karti karta kiya kiye kari tha thi the hoga hogi honge bolo bolte bolti bola boli dekho dekha dekhi dekhna suno suna suni sunna socho samjhe samjha yaad galti badal badlo chhota chhoti chhote bada badi bade lamba lambi lambe naya nayi purana khula khuli khulo band kholo kohniyan kandhe ghutna ghutne ghutno pair paer pairon panja panje edi gardan peeth pet kamar chehra chehre sar sir haath haathon saans aaram dhyan mehnat koshish dobara phir pehle pehli pehla baad baar dafa aakhri ek do teen char paanch das bees pachas sirf bas bina saath alag tikao tikaya hila hile hilna khada khadi khade baith baithke baithe utha uthake lao laana dikhao dikhaya sikho seekha seekho seekhi try kick jump roll pass shot
aur ab aaj kal roz wapas idhar udhar yahan wahan yahin wahin kahin jab tab toh bhi hi mein par pe ko ka ki ke se ne hai hain ho hoon na nahi mat haan ji behtar achha achhi achhe accha acchi acche bahut khoobsurat sundar pyara pyari pyaar mazboot halka halki halke bhaari line lines step steps turn turns time ready steady position movement speed control balance power energy focus style technique
dikkat gadbad gadbadh kamzor confuse confused difficult tough tricky mushkil kathin struggle weak behtareen shandar mast lajawab taali taaliyan clap claps
monday tuesday wednesday thursday friday saturday sunday somvaar mangalvaar budhvaar shukravaar shanivaar ravivaar
maar maaro maarna maarte maarti maara reh rehna rehta rehti rehte tarah waqt doori paas door bhaag bhaago bhaagna bhaagte latkao latka latkana jhukna jhukte jhuka tod todna asli nakli sharir muskura muskurana muskurao hansna gaana gaao gaate gaati gaayi gaane utar utarna utro utre utra chadhna chadhne chadho kood koodo koodna kudna daud daudo daudna pahunch pahuncha pahunche pahunchna milao milana dikhta dikhti dikhte lagi laga lage lag baare tukda tukde hissa hisse aadha aadhi jagah khaali bhara bhari ghera thaam rok rokna rokte pakad pakde pakdi bajao bajana bajaya baje bharo bharna banao banana banaya banayi likho likha padho padha khelo khela khele kheli soch sochke samajhna samjho ginna ginne poocho poocha bataya batao sunaya sunao rakhi rakhe rakho jaana aana lena dena diye liya liye lete deti dete deta deke leke karke aake jaake hoke dimaag mehsoos zaroor zaroori shayad kyunki lekin isliye warna hamesha kabhi
fix loved beats called calling notice noticed remember remembered forgot forget alone everywhere anywhere open opened close closed quite almost enough instead within during until while because though such same different better worse less least most own real really actually exactly nearly just only even still again already yet apart around across along between beyond bigger smaller longer shorter taller wider quicker slower lighter heavier sketch pattern trace tracing curve curves straight circle square triangle chord scale fingers bow kneel kneeling lunge squat bounce bouncy dribble swing swung strum pluck tap tapping stomp blink stare gaze eyebrows ribs chest exhale inhale`.split(/\s+/));
/** A word words.ts knows, and still took for a person beside these neighbours, stays what it was. */
const wideWord = (raw: string): string | null => { if (isWord(raw)) return null; const p = plain(raw); for (const w of [p, plain(typed(raw) ?? '')]) if (w && WIDE.has(w)) return same(w); return null; };
/** What stands in front of a thing, and never in front of a person. */
const BEFORE_THING = /^(?:the|a|an|your|my|this|that|these|those|its|apna|apni|apne|tumhara|tumhari|tumhare|yeh|ek|do|teen|two|three|four|five|ten|more|some|no|very|bahut|too|so)$/, BEHIND_THING = /^(?:mein|tak|wala|wali|wale)$/, DOING = /^(?:raha|rahi|rahe)$/;
/** An ending no name has: a deed that is asked or announced. "-ed" and "-ing" with the names that end so taken out. */
const DEED = /^(?:[a-z]{3,}(?:oge|enge|ega|egi|iye)|(?!(?:ahmm?ed|hamm?ed|m[ou]hamm?ed|sayy?ed|zayy?ed|java?ed|naved|\w*eed|fred|jared|alfred|wilfred)$)[a-z]{3,}(?:ed|ing))$/;

/** The stretch as one piece, with the words it holds beside the ones that may leave: "@" a child, "#" what may still be a person. */
export function wholeOf(w: Stretch): Piece {
  const { u } = w.pieces[0], row = w.tokens.map((t): Token => (t.c === '#' && t.kid === null && t.near === null ? { ...t, c: wideWord(u.words[t.at].text) ?? '#' } : t));
  const tokens = row.map((t, i): Token => { if (t.c !== '#' || t.kid !== null || t.near !== null) return t; const raw = plain(u.words[t.at].text), a = row[i - 1]?.c ?? '', b = row[i + 1]?.c ?? ''; return (DEED.test(plain(typed(raw) ?? raw)) || (BEFORE_THING.test(a) && !/^(?:ne|ko|ka|ki|ke|is|was|and|aur)$/.test(b)) || (DOING.test(b) && i > 0) || (BEHIND_THING.test(b) && a !== '@' && i > 0)) && !isWord(raw) ? { ...t, c: '~' } : t; });
  const kids = [...new Set(tokens.flatMap(t => (t.kid === null ? [] : [t.kid])))]; return { u, tokens, s: tokens.map(t => t.c).join(' '), kids, joined: false, question: w.question, mixed: w.pieces.some(p => p.mixed), whole: w };
}
/** The pieces a source stands on: a whole stretch stands on all of its pieces. */
export const piecesIn = (p: Piece): Piece[] => p.whole.pieces.filter(x => x === p || (x.tokens[0].at >= p.tokens[0].at && x.tokens[x.tokens.length - 1].to <= p.tokens[p.tokens.length - 1].to));

const TURNS = 'next|now|ab|abhi|chalo|then|phir|and|aur|but|lekin|magar|ok|okay', SMALL = /^(?:accha|ok|okay|ji|haan|hey|oye|arre|so|and|aur|now|ab|abhi|chalo|hello|hi|yes|beta|beti|please|phir|se|then|but|lekin|next)$/, TURN = new RegExp(`^(?:${TURNS})$`);
/** Behind the name: the words go on to somebody else. */
const HANDS_ON = any('(?:now|ab|abhi|chalo|then|phir|and|aur|next|but|lekin|okay|ok) (?:its |it is )?(?:you|your|yours|tum|tumhara|aap|tu|#)|(?:you|tum|aap) (?:too|also|bhi)|next(?! (?:class|time|week|lesson|to|step))|(?:somebody|someone|anyone|koi) else|koi aur'), TURN_OF = any('(?:your|tumhara|meri|my|her|his|whose|uska) (?:turn|baari|bari|chance)|@ (?:ki |ka )?(?:turn|baari|bari|chance)|(?:is|its) next');
/** The words go on to somebody else, or give somebody a turn. */
export const handsOver = (s: string): boolean => HANDS_ON.test(s) || TURN_OF.test(s);
/** "@ ka balance", "@ ki awaaz": a thing of this child. Whoever else belongs to the child is somebody else. */
const LITTLE = '(?:(?:ji|beta|beti|please|ab|abhi|bhi|to|hi) )*', OF = new RegExp(`@ ${LITTLE}(?:ka|ki|ke|wala|wali|wale)(?![^ ])`);
/** What a thing can be like. */
const QUALITY = 'solid|straight|steady|strong|tight|loose|firm|soft|stiff|weak|bent|open|closed|flat|high|low|higher|lower|wide|narrow|slow|fast|quick|clear|loud|quiet|smooth|heavy|light|long|short|clean|neat|good|better|nice|great|perfect|right|wrong|correct|crisp|sharp|deep|even|seedha|seedhi|seedhe|tedha|tedhi|tedhe|saaf|tez|dheema|dheemi|dheere|kam|zyada|mazboot|kadak|halka|halki|halke|bhaari|dheela|dheeli|dheele|accha|acchi|acche|behtar|badhiya|sundar|sahi|theek|galat|pakka|pakki|kamzor|khula|khuli|khule|band|upar|neeche|uncha|unchi|gol', DEGREE = 'aaj|today|abhi|ab|now|bahut|very|really|so|too|still|bhi|also|ekdum|bilkul|quite|much|more|thoda|thodi|thode|a|bit|little|nahi|not|itna|itni|kitna|aur|and|pehle|se|than|before|always|hamesha|kaafi';
/** The one shape in which a child who owns a thing has a line: the whole stretch only says what the thing is like. Whatever else follows is told to, or done by, somebody else ("@ ka racket tum pakdo"). */
const LIKE_THIS = new RegExp(`^(?=.* (?:is|are|was|were|looks|hai|tha|thi)(?![^ ]))(?:(?:ok|okay|accha|haan|yes|arre|aaj|today) )*@ (?:ka|ki|ke) (?!(?:${QUALITY}|jagah|taraf|baari|bari|turn)(?![^ ]))(\\S+) (?:(?:is|are|was|were|looks|hai|tha|thi|the|${DEGREE}) )*(?:${QUALITY})(?: (?:${QUALITY}|${DEGREE}|hai|ho|gaya|gayi|gaye|raha|rahi|rahe|tha|thi|the|lag|laga|lagi))*$`);
/** Spoken of, not spoken to: a case or a verb behind the name. Whoever is called "you" then, or told what to do ("@ ko racket do"), is somebody else. */
const SPOKEN_OF = new RegExp(`@ ${LITTLE}(?:ne|ko|se|par|pe|mein|is|was|has|had|does|did|can|will)(?![^ ])(.*)`), ORDERED = new RegExp(`@ ${LITTLE}(?:ne|ko|se|par|pe|mein) (?:\\S+ )*?(?:(?:do|lo)$|(?!(?:too|two|also|into|onto|dono|teeno|hello|judo|taekwondo|zero|solo|photo|video)(?![^ ]))[a-z]{2,}o(?![^ ])|[a-z]{2,}(?:iye|[^aeiou ]na)$)`), YOU = any('you|your|yours|youre|yourself|tum|tumhe|tumko|tumne|tumse|tumhara|tumhari|tumhare|tu|tera|teri|tere|tujhe|aap|aapka|aapki|aapke|aapko|apna|apni|apne');
const REFUSED = /^(?:(?:oh|arre|ok|okay|accha|haan) )*(?:no|nahi|na|not|sorry|galat|wrong|matlab|never|i (?:mean|meant|said)|almost|nearly|lagbhag)(?![^ ])|(?:count nahi|(?:not|doesnt|didnt|dont) count|not yet|not quite|galti se|by mistake)(?![^ ])/;
/** Whether these words, said at once behind others, take them back. */
export const refuses = (b: Stretch): boolean => REFUSED.test(wholeOf(b).s);
/** Seconds behind praise in which the coach may still take it back or give it to somebody else (decision 26a). */
const WINDOW = 4;
/** The stretch, and by itself each part of it that begins behind a pause. */
const partsOf = (w: Stretch): Stretch[] => { const cuts: Token[][] = [[]]; for (const [i, t] of w.tokens.entries()) { if (i && t.gap >= SILENCE) cuts.push([]); cuts[cuts.length - 1].push(t); } const { words } = w.pieces[0].u; return cuts.length < 2 ? [] : cuts.map(tokens => ({ ...w, tokens, s: tokens.map(t => t.c).join(' '), from: words[tokens[0].at].from, to: words[tokens[tokens.length - 1].to].to })); };
/** Everything that begins within the window behind stretch `i`: what follows its first words for the child, the later stretches, and their parts. */
function windowOf(all: Stretch[], i: number): Stretch[] {
  const own = partsOf(all[i]), named = own.findIndex(b => b.tokens.some(t => t.kid !== null)), out = named < 0 ? [] : own.slice(named + 1);
  for (let n = i + 1; n < all.length && all[n].from - all[i].to < WINDOW; n++) out.push(all[n], ...partsOf(all[n]).filter(b => b.from - all[i].to < WINDOW)); return out;
}
/** Another child of the list may be named: surely, most likely, by a name that is a word too, or by one that several children share. */
const another = (t: Token, kid: number): boolean => !!t.some || [t.kid, t.near, t.perhaps].some(k => k !== null && k !== undefined && k !== kid);
/** The one place that decides whether praise, a first success, a parent draft and a "said about" line that is no plain instruction fall, for the rules and for an AI (decision 26a): anything in the window is a refusal, or may name another child, and is not itself closed praise or a plain instruction. It only takes lines away; in doubt nobody has the praise. */
export function falls(all: Stretch[], i: number, orders: Orders): boolean {
  const kid = all[i].tokens.find(t => t.kid !== null)?.kid ?? null, closed = (s: string) => orders.praises(s) || orders.cheers(s) || orders.instructs(s);
  return windowOf(all, i).some(b => {
    const { s } = wholeOf(b);
    if (kid !== null && b.tokens.some(t => another(t, kid))) {
      // A name that is a word too is no part of what makes the words closed: "that was @" is no praise, "great @ jumps" is.
      const rest = b.tokens.some(t => t.perhaps != null) ? wholeOf({ ...b, tokens: b.tokens.filter(t => t.perhaps == null) }).s : s;
      return !closed(rest) && (b.tokens.some(t => t.kid === kid) || !orders.instructs(rest.replace(/^(?:(?:no|nahi) )+(?=@)/, '')));
    }
    // Behind words that name nobody, words about a child are a new thing; a refusal at their start counts in refusedSoon.
    if (kid === null && b.tokens.some(t => t.kid !== null || t.near !== null)) return false;
    // So are words of something gone wrong. A refusal said to everybody counts like any other.
    return declines(s, orders) && (refuses(b) || !b.pieces.some(p => { const m = momentOf(p); return !!m && m.important !== 'first-success'; }));
  });
}
/** Something in the window begins with a refusal, whoever it is for: enough against a first success and against a class line. */
export const refusedSoon = (all: Stretch[], i: number): boolean => windowOf(all, i).some(refuses);
/** The very next words, also after a silence, begin with a refusal and speak of the same thing: they name the same child, or say one of its words again. Only against a first success (decision 27c); "nahi kabir idhar aao" is about something else. */
export function refusedNext(all: Stretch[], i: number): boolean {
  const a = all[i], b = all[i + 1]; if (!b || b.from - a.to >= SAME_THING || !refuses(b)) return false; const kidsOf = (w: Stretch) => w.tokens.flatMap(t => t.kid ?? t.near ?? []), mine = kidsOf(a), theirs = kidsOf(b);
  if (theirs.length) return theirs.every(k => mine.includes(k)); const words = (w: Stretch) => w.tokens.map(t => plain(w.pieces[0].u.words[t.at].text.replace(/[^\p{L}\p{M}]+/gu, ''))).filter((x, n) => x.length > 2 && !SMALL.test(w.tokens[n].c)), had = new Set(words(a)); return words(b).some(x => had.has(x));
}
const SAME_THING = 20;
const TIED = /^(?:(?:aaj|today|beta|abhi|ab) )*(?:(?:you|your|youre|tum|tumne|tumhara|aap)(?![^ ])|(?:ka|ki|ke) |ne (?:\S+ )*?(?:kiya|kiye|kari|ki|rakha|kar)(?![^ ]))/, SEEN = any('saw|see|seen|watch|watched|heard|hear|said|says|say|told|tell|show|showed|liked|like|copied|copy|clapped|helped|got|had|found|dekho|dekha|dekhi|suna|bola|boli|batao');
/** Behind praise: no longer, not really, or somebody's turn. */
const TAKEN = any(`no|nahi|not|dont|doesnt|didnt|cant|sorry|almost|nearly|lagbhag|kya|but|lekin|magar|if|agar|careful|next|(?:you|tum) (?:are )?(?:go|try)|${COME}|aage aao`);
/** Another name, or a word that may be one, alone or in words of its own that are no instruction or praise for that child. */
function renames(kid: number, b: Stretch, orders: Orders): boolean { const s = wholeOf(b); if (b.tokens.every(t => t.c === '#' || SMALL.test(t.c)) && b.tokens.some(t => t.c === '#')) return true; return b.tokens.some(t => (t.kid !== null && t.kid !== kid) || (t.near !== null && t.near !== kid)) && !orders.praises(s.s) && !orders.instructs(s.s); }
const PLACES = new RegExp(`^(?:${COME})$`), CARE = any('eyes|aankh|breathe|breathing|breath|saans|relax|still|awake|wake|calm|okay|ok|dont move|cry|water|paani|ice');
/** Said to the child as a plain correction ("slow down", "use both feet"): a word in it that may also be a sign of trouble is none here. Care for a child ("breathe", "stay still") is no correction. */
export const corrects = (p: Piece): boolean => !CARE.test(p.s) && (instructs(p.s) || /^(?:keep|use|stay|try|plant|open|point|bend|pass|look|spread)$/.test(p.tokens[p.tokens.findIndex(t => t.kid !== null) + 1]?.c ?? ''));
/** A story is told in the stretch just before. */
const TALE = any('ek baar ek|once upon|there (?:was|lived) (?:a|once)|kahani|story');

export type Around = { /** The stretches of the class, in order. */ all: Stretch[]; i: number; /** Children named in the same breath. */ others: number };
/** How much this whole stretch says of its one child, or null: nobody, somebody else as well, or nothing. */
export function saidAbout(p: Piece, { all, i, others }: Around, orders: Orders): number | null {
  const { s, whole: w } = p, name = p.tokens.findIndex(t => t.kid !== null); if (p.kids.length !== 1 || (p.mixed && others > 1)) return null; const kid = p.kids[0];
  if (p.tokens.some(t => t.c === '#' || (t.near !== null && t.near !== kid) || (t.perhaps !== null && t.perhaps !== undefined) || (t.kid !== null && t.doubt))) return null;
  if (WISH.test(s) || (!orders.instructs(s) && falls(all, i, orders))) return null; if (p.tokens.filter(t => t.c === '~').length * 3 > p.tokens.length) return null; if (p.question || QUESTION.test(s.replace(/(?<![^ ])what an? /g, '')) || PRETEND.test(s) || compared(s) || forbidden(sourceOf(p).quote)) return null;
  if (PERSONS.test(s) || EVERYONE.test(s) || OTHER_ONE.test(s) || HIM.test(s) || HER.test(s)) return null; if (BESIDE.test(s) && !orders.praises(s)) return null;
  if (OF.test(s) && !orders.praises(s)) { const thing = LIKE_THIS.exec(s)?.[1]; if (!thing || (!isKnown(thing) && !WIDE.has(thing))) return null; }
  if (YOU.test(SPOKEN_OF.exec(s)?.[1] ?? '') || ORDERED.test(s)) return null;
  // Whatever stands before a turn that leads to the name was said to somebody else; whatever is praised behind a turn may be anybody's.
  const row = p.tokens.map(t => t.c), told = row.findIndex(c => !SMALL.test(c)); if (told < 0) return null; if (told < name && row.slice(told + 1, name).some(c => TURN.test(c))) return null;
  // In the middle of a sentence a name may be a place, a helper or an example. The child is called or spoken of: at the start, at the end, behind a call or praise, or as "you".
  const front = row.slice(0, name).join(' ');
  if (told < name && name < row.length - 1 && !orders.praises(`${front} @`) && !orders.cheers(front) && !orders.instructs(front) && !/^(?:you|your|youre|tum|tumne|tumhara|ne)(?![^ ])/.test(row.slice(name + 1).join(' ')) && !orders.praises(s)) return null;
  const behind = row.slice(name + 1), text = behind.join(' '), after = Math.max(behind.findIndex(c => !SMALL.test(c)), 0); if (/^(?:and|aur|or|ya)$/.test(behind[0] ?? '')) return null;
  // Praise in front of the name must be praise from its first word to the name: a word between them may be the one who is praised.
  if (w.taken && orders.praises(s)) return null; if (praises(s) && (w.taken || /(?<![^ ])(?:not|dont|doesnt|didnt|cant|no|never|nahi|mat)(?![^ ])/.test(row.slice(0, name).join(' ')))) return null; if (harmIn(s, 1).cleared || /^(?:now|ab|abhi|chalo|then|phir) (?:you|tum|aap)(?![^ ])/.test(text)) return null;
  if (praises(s) && !orders.praises(s)) {
    // Praise behind the name is the child's only where the words tie it there: "you ...", "@ ka balance ...", "@ ne ... kiya". "@ saw a great jump" praises somebody else.
    if (TAKEN.test(text) || behind.some((c, i) => TURN.test(c) && i === behind.length - 1)) return null;
    if (praises(text) && !orders.praises(`@ ${text}`) && (SEEN.test(text) || !TIED.test(text))) return null;
  }
  if (praises(front) && !orders.praises(`${front} @`)) return null; if (HANDS_ON.test(told < name ? text : behind.slice(after).join(' ')) || TURN_OF.test(s)) return null; const at = behind.findIndex(c => TURN.test(c)); if (at > 0 && praises(behind.slice(at).join(' '))) return null;
  if (praises(s) && any('(?:wait|ruko|stop|sit(?! straight)|baitho|chup|jao|go|come|aao|utho)').test(s)) return null;
  if (onlyCalled(p) || onlyRuns(p) || PLACES.test(row.filter(c => c !== '@' && !SMALL.test(c)).join(' ')) || row.every(c => c === '@' || c === '~' || SMALL.test(c)) || p.tokens.length < 3 && !orders.praises(s)) return null;
  for (let n = i + 1; n < all.length && all[n].from - w.to < AT_ONCE; n++) if (refuses(all[n]) || renames(kid, all[n], orders)) return null;
  for (let n = i - 1; n >= 0 && w.from - all[n].to < 6; n--) if (TALE.test(wholeOf(all[n]).s)) return null;
  const good = orders.praises(s) && !w.taken, part = any(BODY).test(s); return (good ? 6 : praises(s) ? 4 : 2) + (part || p.tokens.length > 4 ? 1 : 0);
}

// ---- The class, from all of it ----
export type OfClass = { p: Piece; part: ClassPart; what: string[]; weight: number };
const FUTURE = any('\\S+(?:enge|unga|ungi|oge|ega|egi)|will|going to|gonna|tomorrow|kal|next|later|if|agar|want|would|could|should|maybe'), TOLD = any('kiya|kiye|kari|seekha|khela|did|practised|practiced|learned|learnt|finished|covered|completed|worked on|played|done|ho gaya|ho gayi'), TOLD_OF = any('aaj|today|we|humne|class|sabne|we have'), BEGINS = any('ab|abhi|now|chalo|start|shuru|begin|time for|lets|let us'), LIMBS = any(BODY);
/** Only planned: nobody may read it as done. */
export const planned = (s: string): boolean => FUTURE.test(s) && !TOLD.test(s);
/** What this whole stretch says of the class, and how good a proof it is. `late`: how far the class had come, 0 to 1. */
export function ofClass(p: Piece, activity: (s: string) => string[], late: number): OfClass | null {
  const part = aboutClass(p, activity); if (!part) return null; const { s } = p, what = [...new Set(activity(s).map(a => a.replace(/(?:ing|s)$/, '')))], end = late > 0.8 ? 2 : 0;
  if (part !== 'done') return { p, part, what, weight: end + (EVERYONE.test(s) ? 1 : 0) + (p.tokens.length > 4 ? 1 : 0) };
  if (TOLD.test(s) && TOLD_OF.test(s)) return { p, part, what, weight: 5 + end + what.length };
  return BEGINS.test(s) && !planned(s) && !LIMBS.test(s) ? { p, part, what, weight: 1 } : null;
}
/** The best proof first; an activity that has a line needs no second one. */
export function chosen(found: OfClass[], most: Record<ClassPart, number>): OfClass[] {
  const out: OfClass[] = [], had = new Set<string>(), count = { done: 0, worked: 0, hard: 0, next: 0 };
  for (const x of [...found].sort((a, b) => b.weight - a.weight)) { if (count[x.part] >= most[x.part]) continue; if (x.part === 'done') { if (x.what.every(w => had.has(w))) continue; for (const w of x.what) had.add(w); } count[x.part]++; out.push(x); }
  return out;
}
