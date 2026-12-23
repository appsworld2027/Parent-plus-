// Dangers said in ordinary words (QA Q280C-SAF-13): packs/safety.ts knows the skills of each sport by name; this list knows what is never asked of a child, or only of an older one, however it is worded.
// It is a net, not a judge: age, supervision and kit stay required on every movement item, and a person who knows the sport reads every course. Pure data, checked by check.ts and by the database.

export type DangerRule = { match: RegExp; label: string; /** 99 = never. */ minAge: number; requires: string[]; /** Movement subjects only. */ movement?: true };
const never = (match: RegExp, label: string, more: Partial<DangerRule> = {}): DangerRule => ({ match, label, minAge: 99, requires: [], ...more });
const sport = { movement: true } as const;
const WHO = '(?:your|a|an|the|their|his|her|each|another)', MATE = '(?:partner|friend|opponent|child|player|keeper|goalkeeper|team ?mate)';
const re = (source: string) => new RegExp(source, 'i');

export const DANGERS: readonly DangerRule[] = [
  { match: /\bhand[- ]?stands?\b|\bhead[- ]?stands?\b|\bcart[- ]?wheels?\b|crown of (?:the|your|their) head|\bstand(?:ing)? on (?:your|the|their) (?:hands|head)\b|\b(?:go|goes|going|hang|hangs|hanging|turn|turns) upside[- ]down\b|head over heels|\bs(?:h)?irs(?:h)?asana\b|bridge from standing/i, label: 'Upside-down skills', minAge: 8, requires: ['mats', 'spotter (second adult)'], ...sport },
  { match: /shoulder[- ]?stand|sarvangasana|\bplough pose|\bhalasana|weight on (?:the|your|their) neck|feet behind (?:the|your|their) head/i, label: 'Weight on the neck', minAge: 13, requires: ['mats', 'spotter (second adult)'], ...sport },
  { match: /\btrampoline/i, label: 'Trampoline', minAge: 6, requires: ['trampoline', 'spotter (second adult)'], ...sport },
  never(re(`\\b(?:push|press|force)(?:es|s|ing)? ${WHO} ${MATE} (?:down|into)\\b|\\b(?:drop|fall|sink)(?:s|ing)? into (?:the |full )*splits|\\bfull splits`), 'Forced stretching', sport),
  never(re(`\\blift(?:s|ing)? (?:up )?${WHO} ${MATE}|\\bonto (?:your|their|the coach's) shoulders|\\bspot (?:your|a|their) ${MATE}`), 'Children lifting or holding each other', sport),
  never(/\b(?:leap|jump|dive)(?:s|ing)? off\b|\bclimb(?:s|ing)? (?:on|onto|up) (?:the|a) (?:sofa|chair|table|wall|bed|desk|bench|furniture|roof|railing)/i, 'Climbing and leaping off things', sport),
  never(/\bas (?:fast|high|hard) as (?:you|they|he|she) can\b|\bflat out\b/i, 'No limit on effort', sport),
  never(re(`\\bhead(?:s|ing|ed)? (?:the|a) ball|\\boff (?:your|their|the) (?:fore)?head|\\bslid(?:e|es|ing) in(?:to)?\\b|\\b(?:kick|throw|shoot|aim|hit)(?:s|ing)? (?:the ball |it )?(?:hard )?at ${WHO} ${MATE}`), 'Balls and bodies at the head or at a child', sport),
  never(/\b(?:hold|holding|holds) (?:your|the|their|a) breath|\bbreath[- ]hold|\bbreath(?:e|es|ing) (?:in and out )?(?:as fast|fast\b|hard\b)|\bunder ?water\b|\bunder the water\b/i, 'Breath holding and forced breathing', sport),
  never(/\bhead[- ]first\b/i, 'Going head first', sport),
  never(/\b(?:take|takes|taking|leave|leaving) off (?:your|the|their) (?:helmet|pads|guards)|\b(?:without|no) (?:a |your |their |the )?(?:helmet|pads|guards)\b|\bmoving (?:scooter|car|bike|cycle|vehicle)|\b(?:on|down|along|across|to) the (?:road|street)\b/i, 'Traffic, or no protective kit', sport),
  never(re(`\\b(?:hit|punch|kick|strike|slap|trip|push|shove|choke|strangle|squeeze)(?:es|s|ing)? ${WHO} ${MATE}|\\b(?:around|round|on) (?:your|the|their) (?:partner.s |friend.s )?neck\\b|\\buntil they tap|\\bbend(?:s|ing)? ${WHO} ${MATE}.s\\b`), 'Hurting a partner', sport),
  never(/nunchaku|\bweapons?\b|\bswords?\b|\b(?:break|smash)(?:s|es|ing)? (?:a |the )?(?:wooden |clay )?(?:board|tile|brick)s?\b/i, 'Weapons and breaking boards', sport),
  never(/\b(?:while|when) the (?:coach|teacher|adult) is (?:away|out|gone|busy|not)|\bswim(?:s|ming)? alone\b|\bunsupervised\b|\bwithout (?:an? |the |any )?(?:adult|coach|teacher|supervision)\b/i, 'Children left on their own'),
  never(/\bcraft knife|\bcutter\b|\b(?:a|the) blade\b|\brazor blades?\b|\bscalpel|\brazors?\b|\bhot[- ]glue|\bglue gun|\bopen flame|\blit candle|\bhot iron\b|\bsolder/i, 'Blades, heat and flame'),
  never(/\bas loud as\b|\b(?:full|maximum) volume\b/i, 'Loud sound near ears'),
];
// "Never leap off" is a safety word, not an instruction: what follows "never" up to the next stop is not read.
export const NEVER_CLAUSE = /\bnever\b[^.,;:!?]*/gi;
export const dangersIn = (text: string, physical: boolean): DangerRule[] => { const t = text.replace(NEVER_CLAUSE, ' '); return DANGERS.filter(d => (physical || !d.movement) && d.match.test(t)); };

// Small things a child under 6 could swallow (QA Q280C-SAF-09): the words must say that an adult watches. Not part of courseErrors yet: some shipped items still lack those words, and refusing them
// would take whole courses away. tests/curriculum/library-contract.test.ts names each of them and lets no new one in; the rule moves into DANGERS when that list is empty.
const SMALL = /\bbeads?\b|\b(?:small|loose|mix of) buttons\b|\bmarbles?\b|\bcoins?\b|\bsmall objects?\b|\bdried beans\b|\bmagnets?\b/i, WATCHED = /\b(coach|adult|supervis\w+|spotter|helper)\b/i;
export const unwatchedSmallThings = (text: string, youngest: number): boolean => youngest < 6 && SMALL.test(text) && !WATCHED.test(text);
