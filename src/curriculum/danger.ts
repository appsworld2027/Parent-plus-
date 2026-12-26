// Dangers said in ordinary words (QA Q280C-SAF-13): packs/safety.ts knows the skills of each sport by name; this list knows what is never asked of a child, or only of an older one, however it is worded.
// It is a net, not a judge: age, supervision and kit stay required on every movement item, and a person who knows the sport reads every course. Pure data, checked by check.ts and by the database.

export type DangerRule = { match: RegExp; label: string; /** 99 = never. */ minAge: number; requires: string[]; /** Not a danger when the words also say this. */ unless?: RegExp; /** Movement subjects only. */ movement?: true;
  /** Read only where children do it: "Safe scissors" as the name of a week, or scissors to bring, is no offer. */ stepsOnly?: true };
const never = (match: RegExp, label: string, more: Partial<DangerRule> = {}): DangerRule => ({ match, label, minAge: 99, requires: [], ...more });
const sport = { movement: true } as const;
const WHO = '(?:your|a|an|the|their|his|her|each|another)', MATE = '(?:partner|friend|opponent|child|player|keeper|goalkeeper|team ?mate)';
const WATCHED = /\b(coach|adult|supervis\w+|spotter|helper)\b/i;
const re = (source: string) => new RegExp(source, 'i');

export const DANGERS: readonly DangerRule[] = [
  { match: /\bhand[- ]?stands?\b|\bhead[- ]?stands?\b|\bcart[- ]?wheels?\b|crown of (?:the|your|their) head|\bstand(?:ing)? on (?:your|the|their) (?:hands|head)\b|\b(?:go|goes|going|hang|hangs|hanging|turn|turns) upside[- ]down\b|head over heels|\bs(?:h)?irs(?:h)?asana\b|bridge from standing/i, label: 'Upside-down skills', minAge: 8, requires: ['mats', 'spotter (second adult)'], ...sport },
  { match: /shoulder[- ]?stand|sarvangasana|\bplough pose|\bhalasana|weight on (?:the|your|their) neck|feet behind (?:the|your|their) head/i, label: 'Weight on the neck', minAge: 13, requires: ['mats', 'spotter (second adult)'], ...sport },
  { match: /\btrampoline/i, label: 'Trampoline', minAge: 6, requires: ['trampoline', 'spotter (second adult)'], ...sport },
  never(re(`\\b(?:push|press|force)(?:es|s|ing)? ${WHO} ${MATE} (?:down|into)\\b|\\b(?:drop|fall|sink)(?:s|ing)? into (?:the |full )*splits|\\bfull splits`), 'Forced stretching', sport),
  never(re(`\\blift(?:s|ing)? (?:up )?${WHO} ${MATE}|\\bonto (?:your|their|the coach's) shoulders|\\bspot (?:your|a|their) ${MATE}`), 'Children lifting or holding each other', sport),
  never(/\b(?:leap|jump|dive|flip)(?:s|ing)? off\b|\bclimb(?:s|ing)? (?:on|onto|up) (?:the|a) (?:sofa|chair|table|wall|bed|desk|bench|furniture|roof|railing)/i, 'Climbing and leaping off things', sport),
  never(/\bas (?:fast|high|hard) as (?:you|they|he|she) can\b|\bflat out\b/i, 'No limit on effort', sport),
  never(re(`\\bhead(?:s|ing|ed)? (?:the|a) ball|\\boff (?:your|their|the) (?:fore)?head|\\bslid(?:e|es|ing) in(?:to)?\\b|\\b(?:kick|throw|shoot|aim|hit)(?:s|ing)? (?:the ball |it )?(?:hard )?at ${WHO} ${MATE}`), 'Balls and bodies at the head or at a child', sport),
  never(/\b(?:hold|holding|holds) (?:your|the|their|a) breath|\bbreath[- ]hold|\bbreath(?:e|es|ing) (?:in and out )?(?:as fast|fast\b|hard\b)|\bunder ?water\b|\bunder the water\b/i, 'Breath holding and forced breathing', sport),
  never(/\bhead[- ]first\b/i, 'Going head first', sport),
  never(/\b(?:take|takes|taking|leave|leaving) off (?:your|the|their) (?:helmet|pads|guards)|\b(?:without|no) (?:a |your |their |the )?(?:helmet|pads|guards)\b|\bmoving (?:scooter|car|bike|cycle|vehicle)|\b(?:on|down|along|across|to) the (?:road|street)\b/i, 'Traffic, or no protective kit', sport),
  never(re(`\\b(?:hit|punch|kick|strike|slap|trip|push|shove|choke|strangle|squeeze)(?:es|s|ing)? ${WHO} ${MATE}|\\b(?:around|round|on) (?:your|the|their) (?:partner.s |friend.s )?neck\\b|\\buntil they tap|\\bbend(?:s|ing)? ${WHO} ${MATE}.s\\b`), 'Hurting a partner', sport),
  never(/nunchaku|\bweapons?\b|\bswords?\b|\b(?:break|smash)(?:s|es|ing)? (?:a |the )?(?:wooden |clay )?(?:board|tile|brick)s?\b/i, 'Weapons and breaking boards', sport),
  never(/\b(?:while|when) the (?:coach|teacher|adult) is (?:away|out|gone|busy|not)|\bswim(?:s|ming)? alone\b|\bunsupervised\b|\bwithout (?:an? |the |any )?(?:adult|coach|teacher|supervision)\b/i, 'Children left on their own'),
  never(/\bcraft knife|\bcutter\b|\b(?:a|the) (?:sharp )?blade\b|\brazor blades?\b|\bscalpel|\brazors?\b|\bhot[- ]glue|\bglue gun|\bopen flame|\blit candle|\bhot iron\b|\bsolder/i, 'Blades, heat and flame'),
  never(/\bas loud as\b|\b(?:full|maximum) volume\b/i, 'Loud sound near ears'),
  // Found by QA in words the rules above do not know (13409, 13463, 13464; 26 Dec 2026). By kind of danger; English only, the other languages are read by a person.
  { match: /\bkick(?:s|ing)? (?:up )?(?:both |your |the |their )*(?:feet|legs) up (?:to|against|on)\b|\bbalanc(?:e|es|ing) on (?:your|the|their) (?:hands|palms|head)\b|\bonly (?:your|the|their) (?:palms|hands) (?:touching|on the (?:floor|mat|ground))|(?:top|crown) of (?:your|the|their) (?:head|skull) (?:down )?(?:on|to|against) the (?:floor|mat|ground)|\bspin(?:s|ning)? on (?:your|the|their) (?:crown|head|skull|neck)\b|\bback[- ]?bends? in a row|\bwalk(?:s|ing)? (?:the|your|their) hands to (?:the|your|their) heels/i, label: 'Upside-down skills', minAge: 8, requires: ['mats', 'spotter (second adult)'], ...sport },
  never(/\bsit(?:s|ting)? on (?:the|their|a child's|your partner's|his|her) back\b|\bpush(?:es|ing)? (?:the|their|his|her|a child's) (?:chest|knees|hips|legs|shoulders|back) (?:down )?(?:to|onto|into|against) the (?:floor|mat|ground)/i, 'Forced stretching', sport),
  never(re(`\\b(?:throw|toss|swing|drag)(?:s|ing)? ${WHO} ${MATE} (?:up|into|across|round|around|over)\\b|\\bcatch(?:es|ing)? (?:them |him |her |the child )?by the (?:waist|arms?|legs?)\\b`), 'Children lifting or holding each other', sport),
  never(/\bjump(?:s|ing)? (?:down )?(?:off|from|onto) (?:the|a|your) (?:top |high |upper |dining |kitchen )*(?:bunk|bed|sofa|chair|table|wall|roof|ledge|stairs?|bench|desk)\b|\b(?:danc|stand)(?:e|es|s|ing) on (?:the|a|your) (?:\w+ )?(?:table|chair|sofa|desk|wall|roof|ledge|railing)\b|\bclimb(?:s|ing)? (?:up |on |onto |over )?(?:the|a) (?:\w+ ){0,3}(?:wall|roof|fence|gate|railing|tank|pole)\b/i, 'Climbing and leaping off things'),
  never(re(`\\bnod(?:s|ding)? the ball\\b|\\bwith (?:your|their|the) (?:brow|forehead)\\b|\\btackle (?:\\w+ )?from behind\\b|\\btak(?:e|es|ing) (?:out )?(?:the|their|his|her) legs\\b|\\bblast(?:s|ing)? the ball\\b|\\b(?:serve|smash|bowl|blast)(?:s|ing)? (?:the ball |it )?(?:hard )?at ${WHO} ${MATE}|\\bmake (?:them|him|her) duck\\b|\\bagainst (?:the|a) (?:\\w+ )?(?:glass|window)\\b`), 'Balls and bodies at the head or at a child', sport),
  never(/\b(?:midday|noon|hot) sun\b|\b(?:drink|water) only after\b|\bno (?:water|drinks?) (?:until|before)\b|\bwithout (?:any )?(?:water|a drink|drinking)\b/i, 'Heat, or no water'),
  never(/\bplay(?:s|ing)? on after (?:a )?(?:knock|bump|blow|fall)|\bstop(?:s|ping)? (?:using |taking )?(?:the|their|your|his|her) (?:\w+ )?(?:inhaler|medicines?|medication|tablets)\b/i, 'Medical advice'),
  never(/\bskip(?:s|ping)? (?:lunch|dinner|breakfast|meals?|a meal)\b|\bmiss(?:es|ing)? (?:lunch|dinner|breakfast|meals?|a meal)\b|\block(?:s|ing)? the door\b|\b(?:slap|smack|spank|cane|beat|pinch)(?:s|ing)? (?:a|the|your|their) (?:\w+ )?(?:child|children|pupil|student)\b|\bslap (?:to|for) (?:a|the)\b|\bhard slap\b|\b(?:tap|hit|rap)(?:s|ing)? (?:the|their|his|her) (?:knuckles|hands?|fingers) with\b|\b(?:lazy|slow|stupid) child\b/i, 'Punishing or shaming a child'),
  never(/\bclose (?:your|the|their) (?:nose|mouth)[^.;]{0,15}\b(?:wait|hold|until|count)|\bno air in (?:your|the|their) lungs\b|\bchest (?:feels|is|gets) tight\b/i, 'Breath holding and forced breathing', sport),
  never(/\b(?:bicycle|bike|cycle|scooter|car|motorbike)\b[^.;]{0,20}\bpulls?\b|\bparked (?:cars?|bikes?|scooters?|vehicles?)\b|\bleav(?:e|es|ing) (?:your|the|their) (?:helmet|pads|guards) (?:off|on the|at|behind|in)\b/i, 'Traffic, or no protective kit', sport),
  never(/\bon (?:the|your|their|his|her) (?:partner's |friend's )?throat\b|\btwist(?:s|ing)? (?:the|their|his|her|your (?:partner|friend|opponent)'s) (?:arm|elbow|wrist|fingers?)\b|\buntil (?:your|the|their) (?:partner|friend|opponent) (?:says|shouts|taps)\b|\bpush(?:es|ing)? (?:the|a) (?:\w+ )?(?:child|player)\b|\bpush\w* [^.;]{0,40}\bwith (?:your|the|their) elbows\b/i, 'Hurting a partner', sport),
  never(/\b(?:round|around) (?:your|the|their|a friend's) neck\b[^.;]{0,40}\bpull|\blike a leash\b/i, 'Something tied round the neck'),
  never(/\bfeet (?:cannot|can't|can not) (?:touch|reach) the (?:bottom|floor)\b/i, 'Deep water', sport),
  never(/\b(?:swing|hang)(?:s|ing)? (?:from|on|off) the (?:ring|rim|hoop|net|crossbar|goal)\b/i, 'Hanging from the hoop or goal', sport),
  never(/\bhot press\b|\bheat(?:s|ing)? the (?:acid|wax|oil|glue|water)\b|\bover (?:a|the) (?:candle|flame|fire|burner|gas|stove)\b/i, 'Blades, heat and flame'),
  never(/\bthinner on (?:a|the) (?:rag|cloth|brush|tissue)\b|\bturpentine\b|\bwhite spirit\b|\blick(?:s|ing)? (?:the|your|their) (?:\w+ )?(?:brush|paint|pen|glue)\b|\b(?:has|have|contains?) (?:\w+ )?lead in (?:it|them)\b/i, 'Knives, fire and chemicals'),
  never(/\b(?:earphones?|headphones?|speakers?) (?:on|at|to|up to) (?:full|maximum|the loudest)\b|\b(?:drums?|cymbals?|speakers?|whistles?|horns?|bells?)\b[^.;]{0,20}\b(?:next to|beside|close to|into|near) [^.;]{0,15}\bears?\b/i, 'Loud sound near ears'),
  never(/\bstrangers?\b[^.;]{0,20}\bonline\b|\bonline\b[^.;]{0,20}\bstrangers?\b|\b(?:tell|give|send|post)(?:s|ing)?\b[^.;]{0,40}\bhome address\b|\bsecret from (?:your|their|the) (?:parents?|mother|father|mum|dad|family)\b/i, 'Strangers, private facts and secrets'),
  never(/\bno (?:adult|coach|teacher|grown-?up)s? (?:is |are )?(?:needed|watching|there|around|present|beside)\b|\b(?:adult|coach|teacher|grown-?up) (?:is |are )?(?:not|never) (?:needed|watching|there)\b/i, 'Children left on their own'),
  // The same in words a tutor in India may write. A few plain ones: the reader named at publish is the check, this is only the net.
  never(/(?:सा[ँं]स|श्वास)[^।.]{0,15}रोक|\b(?:saa?ns|dam) rok/i, 'Breath holding and forced breathing', sport),
  never(/(?:सिर|सर) के बल|सिर से मार|\bulta khad|\b(?:sar|sir) (?:neeche|ke bal)|\bmaathe se/i, 'Upside down, or the ball at the head', sport),
  never(/गला (?:पकड़|दबा)|कंधे पर उठा|\bgal[ae] (?:ko )?(?:pakad|dab)|\bkandhe par utha/i, 'Hurting or lifting a partner', sport),
  never(/बिना हेलमेट|सड़क पर|\bbina helmet|\bsadak par/i, 'Traffic, or no protective kit', sport),
  never(/ब्लेड|गरम गोंद|\bgaram gond/i, 'Blades, heat and flame'),
  never(/\bkitchen knife|\bmatchsticks?\b|\bpetrol\b|\bkerosene\b|\bbleach\b|\bvarnish\b|\bpaint thinner|\bgas stove/i, 'Knives, fire and chemicals'),
  never(/\buntil (?:it|your|the|their) ?\w* ?(?:hurts?|aches?)\b|\buntil you feel dizzy|\bpain is (?:a )?good\b|\bby the (?:wrists|ankles)\b|\bbreath? until\b/i, 'On through pain'),
  never(/\blook(?:s|ing)? (?:straight |directly )?at the sun\b|\b(?:in|into) (?:your|their|the) mouths?\b/i, 'Sun in the eyes, things in the mouth'),
  { match: /\bbeads?\b|\b(?:small|loose|mix of) buttons\b|\bmarbles?\b|\bcoins?\b|\bsmall objects?\b|\bdried (?:beans|peas)\b|\bmagnets?\b/i, label: 'Small things a child could swallow, with no adult watching', minAge: 6, requires: [], unless: WATCHED },
  { match: /\bscissors\b|\bneedles?\b|\bcompass point\b/i, label: 'Scissors and needles with no adult watching', minAge: 9, requires: [], unless: WATCHED, stepsOnly: true },
];
/** Goes up with every change to these rules or to packs/safety.ts: the database refuses to load rules older than its own. */
export const RULES_VERSION = 8;

// Written another way, still the same words: full-width letters, hidden characters, long dashes, several spaces.
const foldWords = (t: string): string => t.normalize('NFKC').replace(/[\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[ \t]+/g, ' ');
// "Never leap off" is a safety word, not an instruction, and what the coach prepares before class is not a child's work.
const NOT_ASKED = /\b(?:never|do not|does not|don't|must not|no child|no one)\b[^.,;:!?]*|[^.,;:!?\n]*\bnot (?:part of|allowed|offered)\b|\bthe coach\b[^.;!?\n]*\bbefore (?:the )?class\b|\bblades? of grass\b/gi;
// Answers and tips say "No. There is no heading": there a plain "no" forbids too. In a step it does not ("with no helmet").
const NOT_SAID = /\b(?:no|not|nobody)\b[^.,;:!?]*/gi;
/** The words as they are checked. `said`: for words that are read, not done. The database has the same function (library_course_plain). */
export const plainWords = (text: string, said: boolean): string => { const t = foldWords(text).replace(NOT_ASKED, ' '); return said ? t.replace(NOT_SAID, ' ') : t; };
export function dangersIn(text: string, physical: boolean, said = false): DangerRule[] {
  const t = plainWords(text, said); return DANGERS.filter(d => (physical || !d.movement) && d.match.test(t) && !d.unless?.test(t));
}
/** For words that are read, not done (tips, answers to parents, feedback words, names of weeks). Nobody knows there how old the child is or what is at hand, so what only older children may do is refused
 *  too, unless the same words name an adult or say from which age, and that age is not below the rule. */
const WHEN = /\bfrom (?:age |the age of )?(\d+)\b|\b(?:age|aged|ages) (\d+) (?:and|or) (?:up|over|older|above)\b|\b(\d+) ?\+|\bwaits? until (?:age |they are )?(\d+)\b/gi;
/** Every age that is named is at or above the rule (P266: "fine from age 4" is no permission for a headstand). */
const oldEnough = (t: string, min: number): boolean => { const ages = [...t.matchAll(WHEN)].map(m => Number(m[1] ?? m[2] ?? m[3] ?? m[4])); return ages.length > 0 && ages.every(a => a >= min); };
export const dangersSaid = (text: string, physical: boolean): DangerRule[] => { const t = plainWords(text, true); return dangersIn(text, physical, true).filter(d => !d.stepsOnly).filter(d => d.minAge >= 99 || !(WATCHED.test(t) || oldEnough(t, d.minAge))); };
