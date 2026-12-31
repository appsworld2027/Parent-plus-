// The closed order of praise: only a WHOLE stretch as it was heard, before any cut, that fits it from its first word to its last praises a child (docs/product/class-listener/CONTRACT.md, decision 22).
// No list of forbidden words stands here. What the order does not name is left over, and then nobody is praised: a true line may be lost, a wrong one may not stand.
export const NOUN = 'job|work|try|effort|balance|jump|jumping|roll|rolling|cartwheel|handstand|headstand|hold|catch|throw|kick|pass|shot|step|steps|form|shape|control|landing|posture|position|pose|stretch|stretching|movement|move|one|start|listening|focus|dance|dancing|running|run|skipping|bowling|batting|serve|swimming|kicking|hopping|spin|turn|split|splits|bridge|plank|squat|climbing|teamwork|rhythm|helping|sharing|stamina|energy|attitude|attempt|walk|walking|hop|somersault|serving|passing|catching|throwing|swing|glide|sketch|drawing|colouring|singing';
export const BODY = 'head|chin|neck|shoulder|shoulders|arm|arms|elbow|elbows|wrist|wrists|hand|hands|palm|palms|finger|fingers|back|tummy|core|hip|hips|waist|leg|legs|thigh|thighs|knee|knees|ankle|ankles|foot|feet|toe|toes|heel|heels|body|ghutna|haath|paer|kamar|peeth|kandhe|sar|gardan|pet|panje|kohni|ungli|aankh|saans|tang|jaangh|eyes';
export const ACTIVITY = 'warm up|warmup|cool down|cooldown|stretch|stretching|stretches|cartwheel|cartwheels|handstand|handstands|headstand|balance|balance beam|beam|forward roll|backward roll|roll|rolls|somersault|jump|jumps|jumping|skipping|rassi|relay|race|game|games|khel|yoga|dance|naach|obstacle course|kick|kicks|kicking|catch|catching|throw|throwing|pass|passing|dribble|dribbling|bowling|batting|fielding|serve|serving|swimming|floating|kicks|drill|drills|exercise|exercises|squats|plank|planks|bridge|splits|split|hop|hopping|hopscotch|march|marching|run|running|vault|circuit|routine|song|story|kahani|drawing|sketch|sketching|colouring|painting|shading|chess|opening|scales|scale|crawl|crawling|climbing|breathing|meditation|pushups|pyramid|spin|spins|spinning|lunges|frog jumps|star jumps|tag|steps|shapes|test|competition|show';

const whole = (r: string) => new RegExp(`^(?:${r})$`), one = (list: string) => `(?:${list})`;
const NOW = '(?: (?:today|aaj))?', FIRST = '(?:(?:ok|okay|yes|haan|ji|wow|wah|accha|today|aaj) )*', THAT = '(?:(?:that was|that is|thats|it was) )?', DEAR = '(?: (?:beta|beti|ji))?';
/** "Very", and what is praise by itself; what is praise only behind "very" or before a thing. "Accha" alone is a filler. */
const VERY = '(?:(?:very|really|so|bahut|itna|ekdum|bilkul) )', STRONG = 'great|excellent|super|superb|fantastic|wonderful|lovely|amazing|brilliant|perfect|beautiful|awesome|fabulous|impressive|badhiya|zabardast|kamaal', ALONE = `good|nice|${STRONG}`, WITH = 'neat|clean|steady|smooth|acchi|acche', BEHIND = `${WITH}|accha|brave|confident|sundar|sahi`;
const HOW = one(`${VERY}+(?:${ALONE}|${BEHIND})|too good|${ALONE}`), WELL = `${VERY}*(?:well|nicely|beautifully|perfectly|brilliantly)`;
const SHAPE = 'straight|strong|steady|pointed|seedha|seedhe|seedhi', PART = one(BODY.replace(/\|(?:saans|aankh|eyes)(?=\||$)/g, '')), SHAPED = `${one(SHAPE)} ${PART}`, /** Praised without a shape; "very good, head" is a call. */ PAIRS = 'legs|arms|feet|toes|hands';
/** Behind a praise that goes with a deed. */
const DID = '(?: (?:kiya hai|kiya|kari|ki|kar (?:raha|rahi|rahe) hai|kar (?:diya|liya)|tha|thi|laga|hai))';
/** Also a call to begin or to go on: "very good, start mira". */
const CALLS = /^(?:start|turn|step|steps|stop|move|focus)$/;
/** A plan is typed freely: what may be a person, a turn or a "not" is no skill here. */
const NO_SKILL = /(?<![^ ])(?:now|ab|abhi|next|chalo|then|phir|you|your|tum|tumhara|he|she|him|her|his|usne|usko|uska|not|no|nahi|mat|hold|with|and|aur|help|to|of|by)(?![^ ])/;

const VERB = 'bend|straighten|lift|raise|lower|tuck|squeeze|point|push|pull|stretch|reach|lean|land|kick|keep|roll|jump|twist|turn|spread|open|close|tighten|relax|breathe|focus|try|go|start|run|walk|step|do|stand|balance|hop|swing|bring|put|hold(?= (?:it|still|the pose))', WAY = 'up|down|high|higher|low|lower|straight|together|apart|forward|back|slowly|gently|again|more|once more|one more time|please|now|wide|in|out|strong|still|bent|closed|open|faster|slower|the pose|it';
const VERB_H = 'modo|karo|rakho|uthao|jhukao|jhuko|dabao|ghumao|ghumo|kudo|kheencho|failao|badhao|sambhalo|kholo|band karo|chalo', WAY_H = 'upar|neeche|aage|peeche|saamne|seedha|seedhe|seedhi|dheere se|dheere|phir se|dobara|jor se|aaram se|dono|thoda|aur|ek baar';
/** Sentences that call or place a child, and are nobody's name. */
export const COME = 'come here|come|line up|sit down|stand up|get ready|ready|idhar aao|yahan aao|aao|baitho|khade ho jao';

export type Orders = { /** The whole stretch praises its one child, and nothing else is said in it. */ praises(s: string): boolean; /** Praise that names nobody. */ cheers(s: string): boolean; /** A plain instruction, with or without a name. */ instructs(s: string): boolean; /** A first success with its one child, and nobody else in it. */ first(s: string): boolean };
/** `skills`: those of this class, in the spelling of the rules. The orders read the words of pieces.ts: "@" is a child of the list, "#" a word nobody knows. */
export function ordersOf(skills: string[]): Orders {
  const things = [...new Set([...skills.filter(t => /^[\p{L}\p{M}\p{N} ]+$/u.test(t) && !NO_SKILL.test(t)), ...`${NOUN}|${ACTIVITY}|koshish|speed|timing|expression|expressions|tackle|touch|punch|punches|block|blocks|blocking|stance|strike|goal|defending|defence|smile|rhythm|taal|mudra|awaaz|aawaz|lines|colours|shading|strokes|guard|grip|aim`.split('|')])].sort((a, b) => b.length - a.length), THING = one(things.filter(t => !CALLS.test(t)).join('|')), ANY = one(things.join('|'));
  const WHAT = one(`${THING}|${one(SHAPE)} (?:${THING}|${PART})|${PAIRS}`), CRY = 'well done|well played|shabash|wah|wow|bravo|kya baat hai|good going|proud of', PRAISE = one(`(?:a )?${HOW}(?: ${WHAT})?|(?:a )?${one(WITH)} ${THING}|${CRY.replace('|proud of', '')}`), TOLD = one(`${PRAISE}${DID}?|(?:accha|acchi|acche) (?:kiya|kari|kar diya|kar liya)|accha ${THING} (?:tha|thi|hai)`), HARD_WORK = '(?:(?:bahut|itna) mehnat (?:ki|kari|kiya)(?: hai)?)';
  const praises = whole([
    // Praise, then the name; behind it nothing but praise once more, or the shape that is praised.
    `${FIRST}${THAT}(?:${PRAISE} )?${TOLD}(?: beta)? @${DEAR}${NOW}(?: ${one(`${TOLD}|${SHAPED}`)})?${NOW}`,
    `${FIRST}(?:(?:i am|im|we are|very|so|really) )*proud of (?:you )?@`,
    // The name, a small word, then the praise.
    `${FIRST}@${DEAR}(?: ne)?${NOW} ${one(`(?:${PRAISE} )?${TOLD}|${HARD_WORK}`)}${NOW}`,
    `${FIRST}@${DEAR}${NOW}(?: (?:you|has))? (?:did|done) (?:(?:it|that|this) )?${one(`(?:a )?${PRAISE}|(?:(?:the|a) )?(?:${THING} )?${WELL}`)}${NOW}`,
    `${FIRST}@${DEAR}(?: (?:you|is|are|was))* ${one(`doing (?:(?:it|that|this|the ${THING}) )?(?:${WELL}|${PRAISE})|(?:balanced|jumped|landed|rolled|played|worked|danced|listened) ${WELL}|(?:worked|tried) (?:(?:so|very|really) )*hard`)}${NOW}`,
    `${FIRST}@${DEAR}(?: you)? (?:is|are|was|were|looks|looking) ${one(`${VERY}+(?:${ALONE}|${BEHIND})|${STRONG}|a ${HOW} ${THING}`)}${NOW}`,
    `${FIRST}@${DEAR} (?:that was|that is|thats) ${PRAISE}${NOW}`,
    `${FIRST}@ (?:ka|ki|ke|your)${NOW} ${one(`${THING}(?: (?:is|was))?${NOW} ${HOW}${DID}?|${HOW} ${THING}${DID}?`)}${NOW}`,
  ].join('|'));
  const INSTRUCTION = one(`${one(VERB)}(?: (?:your|the|both|a|on|with|into|to|for))*(?: ${one(SHAPE)})?(?: ${one(`${BODY}|${ANY}`)})?(?: ${one(WAY)})*|${one(SHAPE)} ${one(BODY)}(?: ${one(WAY)})*|(?:(?:apna|aapne|${WAY_H}) )*(?:${one(`${BODY}|${ANY}`)} )?(?:${one(WAY_H)} )*${one(VERB_H)}|(?:(?:apna|aapne|dono) )?${one(BODY)} (?:upar|neeche|aage|peeche|seedha|seedhe|seedhi)|${COME}`);
  const instructs = whole(`(?:(?:now|ab|ok|okay|chalo|accha|and|aur|yes|haan) )*(?:@ )?(?:(?:please|you|tum|now|ab) )*${INSTRUCTION}(?: (?:(?:and|aur|then|phir) )?${INSTRUCTION})*(?: please)?(?: @)?`), cheers = whole(`${FIRST}${THAT}${TOLD}(?: ${TOLD})?${NOW}`);
  const OWN = /(?<![^ ])(?:by|on) (?:her|his) own|(?<![^ ])by (?:herself|himself|yourself)|(?<![^ ])(?:did|done|do) (?:her|his|your)(?![^ ])/g, FIRSTS = new RegExp(`^(?:@|=|own|${ANY}|(?:the|a|for|first|very|time|finally|at last|last|ever|it|that|this|all|without|any|help|you|yourself|has|did|done|do|made|got|managed|completed|finished|able|learned|learnt|to|ok|okay|yes|today|aaj|well|good|great|wow|shabash|super|excellent|ne|ko|pehla|pehle|pehli|baar|khud|se|akele|bina|madad|kiya|kari|kar|liya|diya|dikhaya|ho|gaya|gayi|aakhirkar|jumped|landed|rolled|balanced|held|climbed|caught|hai|bahut|accha))(?: |$)`);
  const first = (s: string): boolean => { let left = s.replace(OWN, '='); if ((left.match(/@/g) ?? []).length !== 1) return false; while (left) { const m = FIRSTS.exec(left); if (!m) return false; left = left.slice(m[0].length); } return true; };
  return { praises: s => praises.test(s), cheers: s => cheers.test(s), instructs: s => instructs.test(s), first };
}
const PARTS = new RegExp(`(?<![^ ])(?:${BODY}|face|nose|eye|ear|ears|mouth|teeth|tooth|chest|stomach|muh|naak|kaan|daant)(?![^ ])`), REFUSES = /^(?:no|nahi|na|not|sorry|oh|arre|galat|wrong|matlab|never|i (?:mean|meant|said))(?![^ ])|(?<![^ ])(?:no|nahi|not|dont|doesnt|didnt|cant|sorry|galat|wrong|galti|mistake|mean|meant)(?![^ ])/;
/** A refusal anywhere in words that are no praise and no plain instruction. */
export const declines = (s: string, o: Orders): boolean => !o.praises(s) && !o.cheers(s) && !o.instructs(s) && REFUSES.test(s);
/** Whether words that follow at once take the praise back: a refusal, another name, or a part of the body in words that are no plain instruction. `other`: they name another child. */
export function takesBack(s: string, other: boolean, o: Orders): boolean {
  if (o.praises(s) || o.cheers(s) || o.instructs(s)) return false; return other || REFUSES.test(s) || /^#|(?:^| )#$/.test(s) || PARTS.test(s);
}
