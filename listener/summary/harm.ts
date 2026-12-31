// Harm in the words of a class: a fall, a pain, tears, a danger. In doubt it is told as an important moment, and no passage with such a word goes to an AI (docs/product/class-listener/CONTRACT.md, decision 6).
// What is taken away first: what is denied ("nobody fell", "chot nahi lagi") and what only happened to a thing ("the ball fell down"). What is left counts.
export const any = (list: string) => new RegExp(`(?<![^ ])(?:${list.trim().split(/\s*\n\s*/).join('')})(?![^ ])`);
const all = (list: string) => new RegExp(any(list).source, 'g');

const HEAD = 'head|face|nose|eye|eyes|ear|ears|mouth|chin|teeth|tooth|forehead|neck|lip|lips|jaw|skull|sar|muh|aankh|naak|kaan|daant|gardan|chehra|maatha';
const LIMB = 'shoulder|shoulders|arm|arms|elbow|elbows|wrist|wrists|hand|hands|finger|fingers|thumb|back|chest|tummy|stomach|belly|hip|hips|leg|legs|thigh|thighs|knee|knees|ankle|ankles|foot|feet|toe|toes|heel|heels|rib|bone|haath|paer|kamar|peeth|kandhe|pet|panje|kohni|ungli|tang|jaangh|ghutna';
const PART = `${HEAD}|${LIMB}`;
const GOODS = 'balls?|gend|bottles?|bags?|shoes?|joote|books?|pencils?|pens?|ropes?|rassi|hoops?|cones?|chairs?|box|boxes|bats?|sticks?|rackets?|racquet|caps?|phone|toy|kitab|crayons?|papers?|tables?|chatai|helmet|towel|clothes|kapde|snacks?|cups?|cards?|blocks?|leaf|stumps?|wickets?|shuttle|shuttlecock|ladder|bench|net|board|rings?|stone', WATERS = 'paani|water|juice|rain';
const HARD = 'floor|wall|beam|bar|bars|bench|ground|pole|post|door|table|chair|corner|edge|box|stage|window|ladder|farsh|zameen';
/** What says by itself that it has happened. */
const FACT = `bleed|bleeds|bleeding|bled|blood|khoon|nosebleed|vomits?|vomited|vomiting|puked|ulti|fainted|fainting|faints|unconscious|behosh|breathless|dizzy|chakkar|sprained|fractured|swollen|swelling|sujan|dard|hurting|injured|bruised|wounded|scraped|choking|choked|choke|collapsed|headache|stomachache|toothache|fever|bukhar|burnt|burned|aching|swallowed|limping|limps|limped|cramps?|concussion|kharonch|stung|bitten|tripped|slipped|fell|fallen|gir (?:gaya|gaye|gayi|raha|rahi|rahe)|gira|phisal (?:gaya|gayi|gaye)|chot (?:lagi|hai|aa|aayi|lag (?:gaya|gayi))|(?:is|was|has|have|got|she|he|@) hurt|hurt (?:his|her|my)|jal (?:gaya|gayi)|(?:his|her|the|got|had|has) burns?`;
/** What may also be a warning or a question. */
const OPEN = 'chot|hurts?|pains?|painful|injury|injuries|sprains?|fractures?|faint|sick|bimar|unwell|tabiyat|bruises?|wound|wounds|nausea|nauseous|aches?|falling|falls|gir|giroge|phisal|burning';
/** Words of sport as well: harm only beside a part of the body, or in a warning. */
const LOOSE = 'fall|slip|slips|trip|cut|cuts|cutting|broke|broken|breaking|toot|twisted|bump|bumps|bumped|bang|bangs|banged|knocked|knocks|crash|crashed|crashes|crashing|smashed|collided|struck|scratch|scratched|burn|burns|burning|jal';
const TEARS = 'ro|rona|roya|rone|rula|cry|cries|crying|cried|tears|sob|sobs|sobbing|sobbed|weep|weeping|wept', FELT = 'upset|sad|udaas|scared|afraid|dar|frightened|terrified|angry|gussa|nervous|worried|anxious|panic|panicked|panicking|homesick|lonely|unhappy|ghabra|pareshan';
const SORE = `${FACT}|${OPEN}`, EVERY = `${SORE}|${LOOSE}|${TEARS}|${FELT}`;

const W = '(?:is|was|are|has|have|had|got|get|gets|ever|be|been|even|really|bhi|ko|hua|feeling|feel|any|a|the|down|very|too|so|hi|hai|bahut)';
const DENIED = all(`(?:nobody|no one|none|none of (?:you|us|them)|koi (?:bhi )?nahi|kisi ko (?:bhi )?nahi) (?:${W} ){0,3}(?:${EVERY})(?: (?:down|hurt))?
|(?:(?<!(?:must|should) )not|never|didnt|isnt|wasnt|hasnt|havent|doesnt|arent|werent|without|bina) (?:${W} ){0,2}(?:${EVERY})(?: down)?
|no (?:more )?(?:pains?|blood|bleeding|injury|injuries|tears|crying|chot|dard|fever|falling|bruises?)
|(?:chot|dard|khoon|gir|ro|dar|gussa|ulti|bukhar|chakkar) (?:bhi |to |hi )?nahi(?! (?:ja|jao|jana|jayega|ruk|ruka|ruki|ruke|ruko|rokna|band|kam|theek|bataya|dekha)(?![^ ]))(?: (?:lagi|laga|gaya|gayi))?|nahi (?:gira|roya|giroge|ro (?:raha|rahi)|gir (?:raha|rahi))`);
/** Faces and shapes of a game, "accha laga", a greeting with fists. */
const PLAY = all(`(?:sad|angry|scared|happy|crying) (?:face|cat|bird|lion|bear)|(?:accha|acchi|acche|mushkil|aasan|maza|kaise|theek|sahi|kathin) (?:nahi )?(?:laga|lagi|lag)|(?:rain|leaf|snow) falling|(?:fist|hand) bumps?|bump (?:your )?(?:fists|hands)|ulti (?:taraf|side|disha|direction|ginti)|hit (?:the |a |that |your )?(?:ball|balls|shuttle|shuttlecock|target|gend|drum|drums)`);
const DROPS = 'fell|fallen|falling|falls|fall|gir|gira|broke|broken|toot|cut|slipped|phisal|burnt|burned';
const THING_FREE = all(`(?:${GOODS}|${WATERS}) (?:(?:bhi|is|was|has|just|have|are|all|neeche|down) ){0,2}(?:${DROPS})(?: (?:down|gaya|gayi|gaye|raha|rahi))?`), THING_OWN = all(`(?:${WATERS}|(?:ka|ki|ke|your|his|her|my|the|mera|tera|apna|iska|uska|ne|a) (?:\\S+ )?(?:${GOODS})) (?:(?:bhi|is|was|has|just|have|are|all|neeche|down) ){0,2}(?:${DROPS})(?: (?:down|gaya|gayi|gaye|raha|rahi))?`);
const THING_MADE = all(`(?:cut|cuts|cutting|broke|broken) (?:the |a |your |her |his |this |that |out )*(?:\\S+ )?(?:${GOODS}|shapes?|circles?|square|squares)`);
const WHO = '@|#|him|her|me|them|usko|isko|mujhe|somebody|someone|bachcha|bachche|dost|friend';
/** Said of somebody, whatever else stands there: a blow, a break, no breath, not well. */
const BLOW = 'hit|hits|hitting|bang|bangs|banged|bumps?|bumped|knocks?|knocked|crash|crashes|crashed|smashed|collided|struck|takraya', LAGA = '(?:laga|lagi|lag (?:gaya|gayi)|takraya)';
const BODILY = any(`(?:${BLOW}) (?:\\S+ ){0,5}?(?:${HEAD})|(?:${HEAD}) (?:\\S+ ){0,3}?(?:${BLOW}|${LAGA})
|(?:${BLOW}) (?:(?:his|her|your|my|the|their|@|ka|ki|ke) ){0,3}(?:\\S+ )?(?:${LIMB})|(?:${LIMB}) (?:\\S+ )?(?:${BLOW}) (?:\\S+ ){0,3}?(?:${HARD})|(?:@|#|he|she|they|someone|somebody|koi) (?:\\S+ )?(?:${BLOW}) (?:(?:into|on|against|the|a|to) ){0,3}(?:${HARD})
|(?:${GOODS}|swing) (?:\\S+ ){0,2}?(?:${BLOW}|fell|falls|falling|landed) (?:(?:on|onto|into|in|to|over) )?(?:(?:his|the|her) )?(?:${WHO}|${PART})|(?:was|got|is|been) (?:hit|struck|knocked|banged)|hit by
|(?:${WHO}|uska|uske) (?:\\S+ ){0,2}?(?:ko|par|upar|mein) (?:\\S+ )?(?:${GOODS}) (?:\\S+ ){0,2}?(?:${LAGA}|gir|gira)|(?:${GOODS}) (?:\\S+ )?(?:${WHO}) (?:\\S+ ){0,4}?(?:${LAGA}|gir|gira)|(?:${LIMB}) (?:pe|mein|ko) (?:(?:zor|se|bahut) )*${LAGA}
|(?:${PART}) (?:\\S+ ){0,2}?(?:broken|broke|toot|cut|twisted|scratched|kaat|burning)|(?:broke|broken|cut|cuts|twisted|scratched|scraped|burnt|burned) (?:(?:his|her|your|my|the|their|a|@|ka) ){0,2}(?:\\S+ )?(?:${PART})|(?:got|has|have|had) (?:a |the )?(?:\\S+ )?(?:cut|scratch|bump)
|(?:not|dont|doesnt|didnt|cant|cannot|couldnt|isnt|wasnt|unable|stopped|nahi) (?!(?:forget|hold|stop|rush))(?:\\S+ )?(?:breathe|breathing|breath)|(?:trouble|difficulty|problem|struggling) (?:\\S+ ){0,2}?(?:breathe|breathing|breath)|saans (?:\\S+ ){0,2}?nahi|short of breath
|not (?:feeling|doing|keeping) (?:\\S+ )?(?:well|good|okay|fine|theek)|feel(?:s|ing)? (?:very |so |a bit )?(?:ill|bad)|(?:not|doesnt|didnt|cant|cannot|couldnt) (?:move|walk|get up|feel (?:his|her))|(?:ka|ke) pair (?:mein )?(?:\\S+ ){0,2}?(?:toot|lagi|cut)|(?:is|was|looks|very|fell) ill|theek nahi lag|(?:had|took|has|bad|big|nasty) (?:a |an )?(?:\\S+ )?(?:fall|slip)|bachao`);
const NOT_YET = all(`(?:if|agar|almost|nearly|about to|might|may|will|would|could|warna|otherwise|get|so that|taaki) (?:(?:you|we|he|she|they|it|i|@|someone|somebody|anyone|koi|have|get|be|also|to|will|may|might) ){0,3}(?:${EVERY})(?: (?:down|gaya|gayi))?|(?:gir|phisal|chot|chot lag|ulti ho) (?:jaoge|jayega|jayenge|jana|sakte|padoge|lagegi)|(?:gir|phisal) (?:sakte|na)|giroge`);
const WARNS = any('mat|dont|do not|not|never|nahi|if|agar|warna|otherwise|jaoge|giroge|jayega|jayenge|will|may|might|careful|carefully|sambhalo|sambhal|almost|nearly|bach|so that|taaki|stop|sakte'), AWARE = any('dont be|do not be|not be|mat|dont|nahi');
const FACTS = any(FACT), OPENS = any(OPEN), LOOSES = any(LOOSE), CRIES = any(`${TEARS}|(?:want|wants|wanted) to go home|(?:want|wants|missing|misses) (?:to go to )?(?:his|her) (?:mummy|mom|mother|papa|dad)|mummy chahiye`), FEELS = any(FELT), PERSON = any('@|#|he|she|is|usko|isko|usne|woh|koi|someone|somebody|bachcha|child|baby|girl|boy|they|are|lag|looks|feels|feeling');

export type Harm = { /** What stands there and is not taken back. */ kind: 'injury' | 'upset' | 'warning' | null; /** Something was denied, or happened to a thing only. */ cleared: boolean };
/** The words without what is denied: "nobody fell", "is not hurt". */
export const undenied = (s: string): string => s.replace(DENIED, '-');
const strip = (s: string, owned: boolean) => { const quiet = s.replace(PLAY, '-').replace(DENIED, '-'); return { quiet, left: quiet.replace(THING_MADE, '-').replace(owned ? THING_OWN : THING_FREE, '-') }; };
/** `kids`: how many children are named in these words. */
export function harmIn(s: string, kids: number): Harm {
  const { quiet, left } = strip(s, kids > 0), now = left.replace(NOT_YET, '~'), kind = (k: Harm['kind']): Harm => ({ kind: k, cleared: left !== s });
  if (BODILY.test(quiet.replace(NOT_YET, '~')) || FACTS.test(now)) return kind('injury');
  if (CRIES.test(now)) return kind('upset'); const warned = WARNS.test(left), open = OPENS.test(now);
  if (FEELS.test(now) && !open && (kids > 0 || (PERSON.test(now) && !AWARE.test(now)))) return kind('upset');
  if (now.includes('~') || (warned && (open || any('fall|slip|slips|trip').test(now)))) return kind('warning'); return kind(open ? 'injury' : null);
}
/** Any word of injury, feeling or danger, denied or not: such a passage never goes to an AI. */
const TOUCHY = any(`${SORE}|${LOOSE}|${TEARS}|${FELT}|wet|slippery|geela|dangerous|unsafe|not safe|khatarnaak|missing|fire|aag|medicine|dawai|inhaler|asthma|allergy|allergic|ambulance|first aid|dhakka|pushed|shoved|fights?|fighting|ladai|jhagda|maara|bites?|biting|slap|slaps|slapped|thappad|punch|punched|kaat|kaanch|glass|needles?|smoke|wire|ill|stuck|spilled|spilt|takraya`);
export const touchy = (s: string): boolean => TOUCHY.test(s) || BODILY.test(s.replace(PLAY, '-'));
/** The one child of these words is the one it happened to: nothing but small words stands between the name and the harm. */
const OWN = any(`@ (?:(?:is|was|are|has|had|have|got|gets|ko|ne|to|bhi|bahut|abhi|still|very|really|just|also|again|now|his|her|the|a|ka|ki|ke|se|mein|par|not|feeling|phir|ab|down|on|off|zor|looks|feels|started|crying|upar|${PART}|${GOODS}) ){0,6}(?:${EVERY}|${BLOW}|breathe|breathing|saans|well|ill|lagi|laga|lag|gir)`), BEHIND = any(`(?:next to|beside|behind|near|in front of|with|from|by|like|than|and|aur|#) @|@ (?:se|ke saath|ke paas) (?!gir)|@ (?:ka|ki|ke) (?!(?:${PART}|${GOODS}|upar|\\S+ (?:${PART}))(?![^ ]))`), STRUCK = any(`(?:on|hit|hits|struck|knocked) @`);
export const happenedTo = (s: string): boolean => !BEHIND.test(s) && (OWN.test(s) || STRUCK.test(s));
/** A blow or a push at somebody. */
export const atSomebody = any('(?:hit|hits|kicked|pushed|shoved|punched|slapped|bit|maara) (?:\\S+ )?(?:@|#|him|her|me|them)|(?:at|on) (?:@|#|him|her|me|them)|pushed|bit|fight|fighting|dhakka|thappad|slapped');
export const nobodyDid = any('(?:nobody|no one|koi nahi) (?:is |was |are |ever ){0,2}(?:hit|hits|hitting|push|pushed|pushing|kicked|fight|fighting|bit|biting)');
export const WET = '(?:floor|farsh|zameen|ground|mat|mats|jagah) (?:\\S+ ){0,2}?(?:paani|water|juice|spilled|spilt)|(?:paani|water|juice) (?:\\S+ ){0,4}?(?:floor|farsh|zameen|ground|gir|gira|spilled|spilt|neeche)';
/** Which words are taken back, by their place: denied ("not hurt"), or said of a thing only. The rest of the same breath stands. */
export function clearedOf(s: string, kids: number): Set<number> {
  const same = (m: string) => m.split(' ').map(() => '-').join(' '); let left = s; for (const r of [PLAY, DENIED, THING_MADE, kids > 0 ? THING_OWN : THING_FREE]) left = left.replace(r, same);
  return new Set(left.split(' ').flatMap((w, i) => (w === '-' ? [i] : [])));
}
const FALL = all('fell|fallen|falls?|falling|gir(?: (?:gaya|gaye|gayi|raha|rahi|rahe))?|gira|slipped|tripped|phisal(?: (?:gaya|gayi|gaye))?');
const FALLS = `(?:${FALL.source.replace(/^\(\?<!\[\^ \]\)|\(\?!\[\^ \]\)$/g, '')})`, SOMEBODY = `${WHO}|us|usne|uska|uske|iska|iske|mera|mere|hamara|hamare|kisi|kisike|bachchi|kid|kids|boy|girl|child|baby|everyone|${PART}`;
/** Something fell on somebody; somebody fell from or against a thing of the room. */
const fell = (whom: string) => any(`${FALLS} (?:down |off |right |straight ){0,2}(?:on|onto|over|upon|against|from|off|into) (?:\\S+ ){0,2}?(?:${whom})|(?:${whom}) (?:ke )?(?:upar|par|pe|se) (?:\\S+ ){0,2}?${FALLS}`), FELL_ON = fell(SOMEBODY), FELL_FROM = fell(HARD);
/** Nothing worse than a bare fall in it. In a tale people fall from towers; a song has no such line (decision 24b). */
export const onlyFell = (s: string, kids: number, tale: boolean): boolean => !FELL_ON.test(s) && (tale || !FELL_FROM.test(s)) && harmIn(s.replace(FALL, '-'), kids).kind !== 'injury';
/** Said straight of this child, or to it: "his knee" behind a name is somebody else's. */
const STRAIGHT = any(`@ (?:(?:is|was|are|has|had|have|got|gets|ko|ne|to|bhi|bahut|abhi|still|very|really|just|also|again|now|a|ka|ki|ke|se|mein|par|pe|not|feeling|phir|ab|down|zor|looks|feels|started|upar|your|you|tum|tumko|tumhe|tumhara|tumhari|tumhare|beta|${PART}|${GOODS}|${HARD}) ){0,6}(?:${EVERY}|${BLOW}|breathe|breathing|saans|well|ill|lagi|laga|lag|gir)`);
export const itsOwn = (s: string): boolean => !BEHIND.test(s) && (STRAIGHT.test(s) || STRUCK.test(s));
