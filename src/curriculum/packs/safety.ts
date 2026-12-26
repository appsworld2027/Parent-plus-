// Physical safety rules (P12, D-V4P-06, 16.12). Ported from the V4+ prototype SAFETY table
// (docs/product/coach-v4plus/prototype/src/data.js; README review 3 C and review 5 M2), using this app's equipment words.
// Strictest rule wins: every matching rule is evaluated; the highest minimum age and the union of required equipment apply.
// A blocked activity gets the strictest rule's safe alternative and a one-line "Supervise" reason. Pure; no IO.
import { PACK_MANIFESTS, type AnyPack, type AnyPackCode } from './manifests';
import type { AgeBand } from '../types';

export type SafetyRule = { match: RegExp; label: string; minAge: number; requires: string[]; alternative: string };
const r = (match: RegExp, label: string, minAge: number, requires: string[], alternative: string): SafetyRule => ({ match, label, minAge, requires, alternative });
// Also where the words do not say "jump": "then frogs", bunny hops, a leap. Frog squats stay on the ground, "never leap" forbids it (no look-ahead or look-behind: the database checks the same pattern).
const JUMPS = r(/\bjump|\bhop(?:s|ped|ping|scotch)?\b|(?:^|[^a-z ]|[^r] |[^e]r |[^v]er |[^e]ver |[^n]ever )leap|\bfrogs?(?:$|[^a-z ]| (?:[^s]|s[^q]))|\bbunn(?:y|ies)\b|\bkangaroo|\bspring(?:s|ing)? (?:up|off|from|forward|over)\b/i, 'Jumps and hops', 3, ['mats'], 'Stepping and stopping game');
const INVERTED = r(/cartwheel|headstand|handstand|somersault|backflip|\bflips?\b|vault|\brings\b/i, 'Inverted and flight skills (cartwheels, handstands, flips, vaults, rings)', 8, ['mats', 'spotter (second adult)'], 'Floor-level shape practice');

// 99 = never offered to a child, whatever the age and kit.
export const NEVER = 99;
const POOL = ['shallow pool', 'qualified adult at the water'];
const HARD_BALL_KIT = ['batting helmet', 'batting pads', 'batting gloves', 'abdominal guard', 'practice net'];
const NO_KIT = r(/without (?:a |an |the |any |their |your )?(?:helmet|pads|guards?|gloves|kit)\b/i, 'Playing without protective kit', NEVER, [], 'The same practice with a soft ball and full kit');
const BREATH_HOLD = r(/\b(?:hold|holding|holds|held) (?:(?:the|their|your|his|her|a) )?breath|breath[- ]?(?:hold|retention)|kumbhaka|kapal ?bhati|bhastrika|hyperventilat/i, 'Breath holding and forced breathing', NEVER, [], 'Easy, natural breathing');

const SKATE_KIT = ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'];

// Keys: 'pack:<code>' for a subject's own content; otherwise a specialisation label from the pack manifest (lower case).
export const SAFETY_RULES: Record<string, SafetyRule[]> = {
  'pack:gymnastics': [INVERTED, r(/\broll|\blanding/i, 'Rolls and landings', 5, ['mats'], 'Rocking shapes on the floor'), r(/station/i, 'Practice stations', 5, ['mats'], 'Floor-level shape practice'),
    JUMPS, r(/mats down first/i, 'Floor work on mats', 3, ['mats'], 'Standing shapes')],
  'artistic gymnastics': [r(/\broll/i, 'Rolls', 5, ['mats'], 'Rocking shapes on the floor'), r(/beam/i, 'Low beam', 6, ['low beam', 'mats'], 'Balance walk along a floor line'), r(/\blanding/i, 'Landings', 5, ['mats'], 'Soft-knee stops on the floor'), r(/station/i, 'Station rotation', 6, ['mats'], 'Floor-level shape practice')],
  'rhythmic gymnastics': [r(/ribbon/i, 'Ribbon work', 5, ['ribbons'], 'Arm waves to music'), r(/routine/i, 'Routine', 6, ['mats'], 'Two-move pattern on the spot')],
  'pre-school gymnastics': [r(/\bjump|\blanding/i, 'Jumps and landings', 3, ['mats'], 'Stepping and stopping game'), r(/circuit/i, 'Circuit', 3, ['mats'], 'Follow-the-leader walk')],
  'trampoline': [r(/trampoline|bounc|in the air|sequence/i, 'Trampoline work', 6, ['trampoline', 'spotter (second adult)'], 'Stop-and-freeze shapes on the floor')],
  'pack:football': [r(/heading|header|slide tackle/i, 'Heading and slide tackles', 12, ['soft ball'], 'Passing in pairs'), r(/\b(?:cricket|hockey|leather cricket) balls?\b/i, 'Hard ball', NEVER, [], 'The same practice with a soft ball'), r(/diving|\bdive\b/i, 'Diving', 8, ['mats'], 'Ready stance and side steps'), r(/small games|small-group|small-sided/i, 'Small games', 5, ['soft ball', 'cones'], 'Passing in pairs')],
  'grassroots football': [r(/small-sided/i, 'Small-sided games', 5, ['soft ball', 'small goal'], 'Passing in pairs')],
  'goalkeeping': [r(/\bdiv/i, 'Diving', 8, ['mats', 'goalkeeper gloves'], 'Ready stance and side steps'), r(/catch|collection/i, 'Catching', 5, ['soft ball'], 'Ready stance and footwork')],
  'futsal': [r(/small spaces|mini game/i, 'Mini games', 6, ['soft ball', 'small goal'], 'Passing in a square')],
  // W5 packs 2 (high-risk). Skating: any skating needs age 5+, skates and the full protective kit; falling practice needs mats too.
  'pack:skating': [r(/\bskat|\bglid|wheels|rollerblad/i, 'Skating', 5, SKATE_KIT, 'Balance and posture practice in shoes'),
    r(/\bfall/i, 'Falling safely', 5, ['thick mats', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'], 'Bend the knees and touch the floor in shoes'),
    r(/backward/i, 'Skating backwards', 7, SKATE_KIT, 'Forward glides on flat ground'),
    r(/speed|\brac(e|ing)\b|downhill|slope/i, 'Speed and slopes', 8, SKATE_KIT, 'Slow glides on flat ground'),
    r(/\bjump|ramp|trick|\bspin|stairs?\b|kerb|curb/i, 'Jumps, ramps, tricks and spins', 10, [...SKATE_KIT, 'spotter (second adult)'], 'Glide and stop on flat ground')],
  // Martial arts: techniques into the air 6+ on mats; throws 12+ with a spotter; sparring or contact 12+ with pads and a mouth
  // guard; head contact is never offered to children (minimum age above every age band).
  'pack:martial_arts': [r(/\bkick|\bpunch|\bstrike|\bblock(s|ing)?\b|\bchop/i, 'Kicks, punches and strikes', 6, ['mats'], 'Stance and balance shapes'),
    r(/break ?fall|ukemi|\bfall|\broll(?:s|ing)?\b|slap(?:s|ping)? the mat|thick mats/i, 'Breakfalls and rolls', 6, ['thick mats'], 'Stance and balance shapes'),
    r(/\bthrow|takedown|\bsweep|grappl|wrestl/i, 'Throws and takedowns', 12, ['mats', 'spotter (second adult)'], 'Balance and stance pairs without contact'),
    r(/\bspar|kumite|contact|free fight|\bfight/i, 'Sparring and contact', 12, ['mats', 'protective pads', 'mouth guard'], 'Shadow techniques in the air'),
    r(/\bchok(?:e|es|ing)\b|strangl|arm ?bar|(?:joint|wrist|arm|neck) ?lock/i, 'Chokes and joint locks', NEVER, [], 'Balance and stance pairs without contact'),
    r(/nunchaku|\bweapons?\b|\bsword|\bstick fight|\b(?:break|breaking|smash) (?:a |the )?(?:wooden |clay )?(?:board|tile|brick)s?\b/i, 'Weapons and board breaking', NEVER, [], 'Shadow techniques in the air'),
    r(/(kick|strike|punch|contact)\w* (to|at) the (head|face)|head contact|head kick/i, 'Head contact', 99, ['mats', 'protective pads', 'mouth guard', 'headguard'], 'Body-level target pads')],
  // V6 course library (P289, 23 Dec 2026). Cricket: soft ball and light bat only below 13; bowling at the body is never offered.
  'pack:cricket': [NO_KIT,
    r(/\bbouncers?\b|short[- ]pitched|\bbeamers?\b|(?:bowl|throw|aim)\w* at (?:the |a )?(?:body|head|batter)/i, 'Bowling at the body', NEVER, [], 'Slow underarm feeds along the ground'),
    r(/\b(?:hard|leather|season|cork|real cricket) balls?\b/i, 'Hard ball', 13, HARD_BALL_KIT, 'The same practice with a soft ball'),
    r(/\bdiv(?:e|es|ing)\b|\bslid(?:e|es|ing)\b/i, 'Diving and sliding in the field', 13, ['mats', 'soft ball'], 'Low stop with one knee down'),
    r(/\b(?:fast|pace|quick) bowling\b|\bbowl(?:s|ing)? (?:fast|flat out|at full (?:speed|pace))/i, 'Fast bowling', 13, ['soft ball'], 'Slow bowling from a standing start'),
    r(/\bhigh (?:catch|ball|throw)|\bskier/i, 'High catches', 9, ['soft ball'], 'Low catches from a gentle underarm throw'),
    r(/\bbat(?:s|ting|ter|ters)?\b/i, 'Batting', 6, ['light bat', 'soft ball'], 'Batting stance with empty hands')],
  // Swimming: anything in the water needs a shallow pool AND a qualified adult at the water; deep water, diving in, jumping in,
  // underwater swimming and breath holding are never offered. Land practice is the only content before the kit is confirmed.
  'pack:swimming': [BREATH_HOLD,
    r(/\bdeep(?:er)? (?:water|end|pool)|out of (?:their|your|his|her) depth|\btread(?:ing)? water|open water|\b(?:river|lake|sea|canal)\b/i, 'Deep water', NEVER, [], 'Standing-depth practice beside a qualified adult'),
    r(/\bdiv(?:e|es|ing)\b|\bjump(?:s|ing)? (?:in|into)\b|head[- ]first/i, 'Diving and jumping in', NEVER, [], 'Climbing in slowly by the steps'),
    r(/\bunder ?water\b/i, 'Swimming underwater', NEVER, [], 'Breathing out with the mouth at the surface'),
    r(/\brac(?:e|es|ing)\b|against the clock/i, 'Races', 9, POOL, 'Slow, smooth lengths at each child\'s own pace'),
    r(/\b(?:pool|swim(?:s|mer|mers|ming)?|floats?|floating|kickboards?|splash\w*|bubbles?|in(?:to)? the water|freestyle|front crawl|backstroke|breaststroke)\b/i, 'Anything in the water', 6, POOL, 'Stretching and shape practice on land')],
  'pack:badminton': [r(/jump(?:ing)? smash/i, 'Jump smash', 13, ['racket', 'shuttles'], 'Soft overhead clears'),
    r(/\bsmash|\bnet kill/i, 'Smashes and net kills', 9, ['racket', 'shuttles'], 'Soft overhead clears'),
    r(/\bracke?ts?\b|\bracquets?\b/i, 'Racket work', 6, ['racket'], 'Shuttle catching with empty hands')],
  'pack:tennis': [r(/\b(?:standard|hard|yellow|full[- ]pressure) (?:tennis )?balls?\b/i, 'Standard tennis balls', 13, ['racket'], 'The same practice with soft tennis balls'),
    r(/\boverhead\b|\bsmash|\bvolley/i, 'Overheads and volleys', 9, ['racket', 'soft tennis balls'], 'Underarm start and a gentle rally'),
    r(/\bracke?ts?\b|\bracquets?\b/i, 'Racket work', 6, ['racket'], 'Rolling and catching with empty hands')],
  'pack:basketball': [r(/\bdunk|\bhang(?:s|ing)? (?:from|on) the (?:rim|hoop|ring|net)/i, 'Dunking and hanging on the rim', NEVER, [], 'Set shots at a low hoop'),
    r(/full[- ]court|five[- ](?:a[- ]side|on[- ]five|versus)|box(?:ing)? out|body contact|\bscreens?\b/i, 'Full-court and contact play', 13, ['basketball', 'hoop'], 'Three-a-side with no contact'),
    r(/\blay[- ]?ups?\b|\brebound|jump shot/i, 'Lay-ups, rebounds and jump shots', 9, ['basketball', 'hoop'], 'Set shots with both feet on the floor'),
    r(/\bhoops?\b|\bshoot(?:s|ing)?\b/i, 'Shooting', 6, ['basketball', 'hoop'], 'Chest passes to a wall target')],
  'pack:dance': [INVERTED, r(/routine/i, 'Routine', 6, ['music player'], 'Two-step pattern on the spot')],
  'bharatanatyam': [r(/araimandi/i, 'Araimandi holds', 6, ['music player'], 'Standing tall posture')],
  'kathak': [r(/chakkar|spin/i, 'Chakkars (spins)', 7, ['music player'], 'Slow turns on the spot')],
  'bollywood dance': [r(/direction change|routine/i, 'Routine', 6, ['music player'], 'Groove on the spot')],
  'contemporary': [r(/floor work|floor and breath|release/i, 'Floor work', 7, ['music player', 'studio with mirror'], 'Standing flow')],
  'hip hop': [r(/head ?spin|back ?spin|power move|windmill|flare/i, 'Spins and power moves', 13, ['mats', 'spotter (second adult)'], 'Groove on the spot')],
  'folk': [r(/dandiya|props/i, 'Dandiya', 6, ['dandiya sticks'], 'Clap patterns in a circle')],
  // Wording-proof (QA P137 M3): one-leg balances and sun sequences are gated by what they are, not by one phrase.
  'pack:yoga': [INVERTED, BREATH_HOLD, JUMPS, r(/shoulder ?stand|\bplough pose|\bcrow\b|\bwheel pose|\bscorpion/i, 'Weight on the neck or hands', 13, ['mats', 'spotter (second adult)'], 'Table-top and child\'s pose'), r(/balance pose|supervised balance|standing balance|\btrees?\b|one (leg|foot)|single[- ]leg/i, 'Balance poses', 6, ['mats'], 'Seated balance games'),
    r(/salutation|sun ?flow|sun salute|surya namaskar/i, 'Sun salutation', 8, ['mats'], 'Seated breathing flow')],
  'kids yoga': [r(/partner balance|balance poses/i, 'Partner balance', 5, ['mats'], 'Seated balance games')],
  'hatha': [r(/salutation|standing poses/i, 'Sun salutation and standing poses', 8, ['mats'], 'Seated breathing flow')],
  'mindfulness': [r(/body scan/i, 'Body scan', 6, ['quiet space'], 'Listening game')],
};

// Equipment words a pack may use for a required item (case-insensitive). Exported for scripts/build-course-seed.mjs: the database checks the same rules.
export const SATISFIES: Record<string, string[]> = {
  'mats': ['mats', 'mat', 'yoga mat', 'yoga mats'],
  'soft ball': ['soft ball', 'soft balls', 'soft size-appropriate balls', 'ball', 'balls', 'futsal ball'],
  'small goal': ['small goal', 'small goals', 'small goal or two cones'],
  'racket': ['racket', 'light racket', 'junior racket'],
  'basketball': ['basketball', 'small basketball'],
  'hoop': ['hoop', 'low hoop'],
  'cones': ['cones', 'coloured cones', 'flat markers'],
  'music player': ['music player', 'open floor and music player'],
  'quiet space': ['quiet space', 'open floor space'],
};
// Kit that is never enough on its own, in any subject: whatever the words say, the item beside it must be listed too.
export const COMPANION_KIT: Record<string, string[]> = { 'shallow pool': ['qualified adult at the water'], 'skates': SKATE_KIT.slice(1), 'trampoline': ['spotter (second adult)'] };
const has = (equipment: string[], need: string) => { const set = new Set(equipment.map(e => e.trim().toLowerCase())); return (SATISFIES[need] ?? [need]).some(n => set.has(n)); };
export const BAND_MIN_AGE: Record<AgeBand, number> = { '3-5': 3, '6-8': 6, '9-12': 9, '13+': 13 };
const youngest = (bands: AgeBand[]) => bands.length ? Math.min(...bands.map(b => BAND_MIN_AGE[b])) : 0;

export type Gate = { allowed: boolean; minAge: number; requires: string[]; rules: string[]; alternative?: string; reason?: string };
export type GateInput = { specialisation?: string; youngestAge?: number; equipment?: string[] };

const norm = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase() : '');
const UNKNOWN: Gate = { allowed: false, minAge: 0, requires: [], rules: ['Unknown subject'], alternative: 'Floor-level shape practice', reason: 'Supervise: this subject is not recognised, so no movement activity is offered.' };

// Fail closed (QA P137 M1): subject and specialisation are trimmed and case-folded; an unknown subject is denied.
// specialisation 'all' applies every specialisation rule of the subject (used before the specialisation is known).
export function gateActivity(subject: AnyPackCode | string, text: string, input: GateInput): Gate {
  const code = norm(subject) as AnyPackCode;
  const manifest = Object.prototype.hasOwnProperty.call(PACK_MANIFESTS, code) ? PACK_MANIFESTS[code] : undefined;
  if (!manifest) return { ...UNKNOWN, rules: [...UNKNOWN.rules] };
  if (!manifest.physical) return { allowed: true, minAge: 0, requires: [], rules: [] };
  const spec = norm(input.specialisation);
  const specRules = spec === 'all' ? Object.keys(manifest.specialisations).flatMap(k => SAFETY_RULES[k.toLowerCase()] ?? []) : spec ? SAFETY_RULES[spec] ?? [] : [];
  const rules = [...(SAFETY_RULES[`pack:${code}`] ?? []), ...specRules].filter(x => x.match.test(text ?? ''));
  if (!rules.length) return { allowed: true, minAge: 0, requires: [], rules: [] };
  const minAge = Math.max(...rules.map(x => x.minAge));
  const requires = [...new Set(rules.flatMap(x => x.requires))];
  const known = typeof input.youngestAge === 'number' && Number.isFinite(input.youngestAge) && Array.isArray(input.equipment);
  const allowed = known && input.youngestAge! >= minAge && requires.every(n => has(input.equipment!, n));
  // The safe alternative comes from the strictest rule: highest minimum age, then most required items.
  const strictest = [...rules].sort((a, b) => b.minAge - a.minAge || b.requires.length - a.requires.length)[0];
  const labels = [...new Set(rules.map(x => x.label))];
  return allowed ? { allowed, minAge, requires, rules: labels }
    : { allowed, minAge, requires, rules: labels, alternative: strictest.alternative, reason: minAge >= NEVER ? `Supervise: ${labels.join('; ')}: not offered to children.` : `Supervise: ${labels.join('; ')} need age ${minAge}+ and ${requires.join(', ')}.` };
}

// Pack-level check run at load (loader.ts) and in tests: a physical pack's own content must already meet its strictest rules,
// and a template may list only materials that are in its own equipment (so an age-and-equipment-gated plan never shows more).
export function packSafetyErrors(pack: AnyPack): string[] {
  if (!pack.physical) return [];
  const errors: string[] = [];
  const check = (at: string, text: string, bands: AgeBand[], equipment: string[]) => {
    for (const rule of (SAFETY_RULES[`pack:${pack.code}`] ?? []).filter(x => x.match.test(text))) {
      if (youngest(bands) < rule.minAge) errors.push(`${at} ${rule.label} needs age ${rule.minAge}+ but is offered from age ${youngest(bands)}`);
      for (const need of rule.requires) if (!has(equipment, need)) errors.push(`${at} ${rule.label} needs ${need} in its equipment`);
    }
    for (const [item, needs] of Object.entries(COMPANION_KIT)) if (has(equipment, item)) for (const need of needs) if (!has(equipment, need)) errors.push(`${at} ${item} needs ${need} in its equipment`);
  };
  pack.sessionTemplates.forEach((t, i) => {
    const at = `sessionTemplates[${i}] (${t.id})`;
    const have = new Set(t.equipment.map(e => e.toLowerCase()));
    for (const m of t.materials) if (!have.has(m.toLowerCase())) errors.push(`${at} material "${m}" is not in its equipment`);
    check(at, [t.title, t.objective, ...t.stages.flatMap(s => [s.title, ...s.steps])].join(' \n '), t.ageBands, t.equipment);
  });
  pack.activities.forEach((a, i) => check(`activities[${i}] (${a.id})`, [a.title, a.objective, ...a.preparation, ...a.steps, a.easier, a.harder].join(' \n '), a.ageBands, a.equipment));
  return errors;
}

// Pre-gate kit (age and equipment not yet known): fixed and fail closed. It is never derived from a pack's smallest template kit,
// so apparatus (trampoline, beam, spotter, balls, cones) can never appear before the coach confirms age and equipment.
// The one rule for Today, the studios, the planner and Try This (P125, via L1).
export const SAFE_PRE_EQUIPMENT: readonly string[] = Object.freeze(['open floor space', 'mats']);
const SAFE_PRE_WORDS = new Set(['open floor space', ...SATISFIES.mats]);
export const withinSafePre = (equipment: string[]) => equipment.every(e => SAFE_PRE_WORDS.has(e.trim().toLowerCase()));
const templateText = (t: AnyPack['sessionTemplates'][number]) => [t.title, t.objective, ...t.stages.flatMap(s => [s.title, ...s.steps])].join(' \n ');
const activityText = (a: AnyPack['activities'][number]) => [a.title, a.objective, ...a.preparation, ...a.steps, a.easier, a.harder].join(' \n ');
// What a coach may be shown before the gate: non-physical packs show everything; physical packs only content that needs no more
// than the pre-gate kit and names no skill gated by the subject or by any of its specialisations (fail closed, QA P137).
export function preGateTemplates(pack: AnyPack): AnyPack['sessionTemplates'] {
  if (!pack.physical) return pack.sessionTemplates;
  return pack.sessionTemplates.filter(t => withinSafePre(t.equipment) && withinSafePre(t.materials) && gateActivity(pack.code, templateText(t), { specialisation: 'all' }).allowed);
}
export function preGateActivities(pack: AnyPack): AnyPack['activities'] {
  if (!pack.physical) return pack.activities;
  return pack.activities.filter(a => withinSafePre(a.equipment) && gateActivity(pack.code, activityText(a), { specialisation: 'all' }).allowed);
}

/** Lessons a class has first, in this order, before anything else that uses this kit. In the app and not in the course, so an edited course cannot lose it. */
export const FIRST_LESSONS: Record<string, { kit: string; lessons: readonly string[] }> = { skating: { kit: 'skates', lessons: ['sk-kit-check', 'sk-fall', 'sk-stop'] } };
/** Lessons and ideas a class gets only after the lessons they build on, whatever the number of classes a week (QA-DEF-14018; the list is P297's reading, not yet a sport coach's). Each inner list is one need: any lesson
 *  of it will do. Only where a child could be hurt: the order of other lessons is the course's own. In the app and not in the course, for the same reason. */
type Needs = readonly (readonly string[])[];
const after = (ids: string, ...needs: Needs): Record<string, Needs> => Object.fromEntries(ids.split(' ').map(id => [id, needs]));
const GLIDE = ['sk-glide'], STEADY = ['gy-body-awareness', 'gy-tiptoe-paths'], RACKET = ['tn-racket-friends'], GRIP = ['bd-grip-balance'], CLEAR = ['bd-overhead-clear'], BAT = ['cr-grip-stance'], BOWL = ['cr-bowl-action'], LAND = ['bb-stop-land'], SHOT = ['bb-set-shot'];
export const BUILDS_ON: Record<string, Record<string, Needs>> = {
  skating: { ...after('sk-lemons sk-turns sk-one-foot sk-a-cone-curve sk-a-lemons sk-a-follow sk-a-scooter-push sk-a-heel-brake sk-a-toe-drag sk-a-one-foot sk-a-back-wall', GLIDE), ...after('sk-share-floor', GLIDE, ['sk-turns']) },
  gymnastics: { ...after('gy-rolls gy-jumps gy-a-roll gy-a-jump-count gy-a-cone-hop', STEADY), ...after('gy-low-beam gy-a-beam-touch', ['gy-tiptoe-paths']), ...after('gy-trampoline-first gy-a-bounce-stop', ['gy-jumps']), ...after('gy-bring-together', STEADY, ['gy-rolls'], ['gy-jumps']) },
  basketball: { ...after('bb-layup bb-a-long-short-up', LAND, SHOT), ...after('bb-rebound bb-a-two-hand-grab', LAND) },
  martial_arts: { ...after('mr-side-breakfall mr-a-side-slap', ['mr-breakfall']), ...after('mr-a-pad', ['mr-kicks', 'mr-knee-chamber']), ...after('mr-form mr-a-form', ['mr-punch-block'], ['mr-kicks', 'mr-knee-chamber']) },
  tennis: after('tn-forehand tn-backhand tn-start-point tn-overhead-serve tn-net-play tn-rally-team tn-mini-match tn-a-ball-walk tn-a-down-up tn-a-gate-forehand tn-a-backhand-pairs tn-a-wall-friend tn-a-underarm-target tn-a-serve-ladder tn-a-catch-volley tn-a-rally-count tn-a-move-up-back', RACKET),
  badminton: { ...after('bd-low-serve bd-overhead-clear bd-net-touch bd-rally-partners bd-half-court-game bd-doubles-move bd-a-tap-ups bd-a-egg-walk bd-a-grip-switch bd-a-serve-spot bd-a-push-serve bd-a-balloon-rally bd-a-feed-clear bd-a-net-tip bd-a-wall-tap bd-a-far-near bd-a-rally-ladder', GRIP), ...after('bd-drop-shot bd-steep-hit', GRIP, CLEAR) },
  cricket: { ...after('cr-straight-drive cr-a-bat-balance cr-a-still-ball cr-a-drop-hit cr-a-leave-play', BAT), ...after('cr-pairs-game', BAT, BOWL), ...after('cr-line-length cr-a-runup-count', BOWL) },
};
