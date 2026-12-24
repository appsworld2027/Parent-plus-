// Pack manifests (BUILD-PLAN W5.1): the small, always-loaded part of every expertise pack (code, label, physical flag and the
// classifier keywords), so subject detection works before any pack content is fetched. Content lives in packs/<code>.ts and
// is loaded lazily through ../registry.ts. Each pack file spreads its own manifest; tests/v4plus/pack-loader.test.ts checks
// that the four W0 pack files still match the copies below.
import type { ExpertisePack, PackCode } from '../types';
import { manifest as m, type PackManifest } from './build';
import { ARTS_LANGUAGE_LOADERS, ARTS_LANGUAGE_MANIFESTS } from './lanes/artsLanguage';
import { SPORT_LOADERS, SPORT_MANIFESTS } from './lanes/sport';

export type { PackManifest };

export const LATER_PACK_CODES = ['football', 'dance', 'music', 'chess', 'maths', 'storytelling', 'yoga', 'handwriting', 'tuition', 'skating', 'martial_arts'] as const;
export type LaterPackCode = (typeof LATER_PACK_CODES)[number];
// PackCode (../types.ts) lists every code since the W5 wiring step; these aliases stay for the loader and pack files.
export type AnyPackCode = PackCode;
export type AnyPack = ExpertisePack;

export const PACK_MANIFESTS = {
  drawing: m('drawing', "Drawing", false, ["drawing","draw","art","arts","sketch","colouring","coloring","doodle","doodling","chitrakala","clay","strokes","illustration","crayon"], {"sketching":["sketching"],"shading":["pencil shading"],"cartooning":["cartoon","cartoons"],"mandala":["mandala art"],"clay modelling":["clay modeling"]}),
  phonetics: m('phonetics', "Phonetics", false, ["phonics","phonetics","phonetic","letter sounds","sounds","reading","abc","alphabet","spelling","reading readiness"], {"sounds with actions":["jolly phonics"],"synthetic phonics":[],"blending":["blends","blend"],"pronunciation":["diction"],"sight words":[]}),
  gymnastics: m('gymnastics', "Gymnastics", true, ["gymnastics","gymnastic","gym","tumble","tumbling","cartwheel","cartwheels","acrobatics","acrobatic","handstand","handstands","flexibility","balance beam","somersault"], {"artistic gymnastics":[],"rhythmic gymnastics":[],"trampoline":[],"pre-school gymnastics":["toddler gym"]}),
  general: m('general', "Your classes", false, [], {}),
  football: m('football', 'Football', true, ['football', 'soccer', 'futsal', 'dribbling', 'goalkeeping', 'goalkeeper', 'striker'], { 'futsal': [], 'goalkeeping': ['goalkeeper', 'keeper training'], 'grassroots football': ['grassroots'] }),
  dance: m('dance', 'Dance', true, ['dance', 'dancing', 'dancer', 'choreography', 'zumba', 'nritya', 'hip hop', 'hiphop', 'contemporary dance', 'folk dance'], { 'bharatanatyam': ['bharatnatyam'], 'kathak': [], 'hip hop': ['hiphop', 'hip-hop'], 'bollywood dance': ['bollywood'], 'ballet': [], 'freestyle': [], 'contemporary': ['contemporary dance'], 'folk': ['folk dance', 'garba', 'dandiya'] }),
  music: m('music', 'Music', false, ['music', 'musical', 'keyboard', 'piano', 'guitar', 'violin', 'tabla', 'flute', 'ukulele', 'drums', 'sangeet'], { 'carnatic music': ['carnatic'], 'hindustani music': ['hindustani'], 'piano': ['keyboard'], 'guitar': [], 'tabla': [], 'western vocals': ['western vocal'] }),
  chess: m('chess', 'Chess', false, ['chess', 'checkmate', 'chess club', 'grandmaster'], { 'tactics': ['chess tactics', 'puzzles'], 'openings': ['chess openings'], 'endgames': ['endgame'] }),
  maths: m('maths', 'Maths', false, ['maths', 'math', 'mathematics', 'numeracy', 'abacus', 'vedic maths', 'arithmetic', 'mental maths', 'ganit'], { 'abacus': [], 'vedic maths': ['vedic math'], 'mental maths': ['mental math', 'mental arithmetic'], 'olympiad maths': ['maths olympiad', 'math olympiad'] }),
  storytelling: m('storytelling', 'Storytelling', false, ['storytelling', 'story telling', 'stories', 'story time', 'storytime', 'story club', 'creative writing', 'drama', 'theatre', 'puppetry'], { 'creative writing': [], 'drama': ['theatre', 'theater'], 'puppetry': ['puppets'], 'public speaking': ['elocution'] }),
  yoga: m('yoga', 'Yoga', true, ['yoga', 'yog', 'asana', 'asanas', 'pranayama', 'surya namaskar', 'mindfulness', 'meditation'], { 'kids yoga': ['yoga for kids', 'children yoga'], 'pranayama': ['breathing'], 'mindfulness': ['meditation'], 'hatha': ['hatha yoga'] }),
  handwriting: m('handwriting', 'Handwriting', false, ['handwriting', 'hand writing', 'cursive', 'penmanship', 'writing skills', 'lettering'], { 'cursive': ['cursive writing', 'joined writing'], 'print writing': ['print script'] }),
  tuition: m('tuition', 'Tuition', false, ['tuition', 'tuitions', 'tutoring', 'tutor', 'homework', 'coaching classes', 'science', 'social studies', 'evs', 'school subjects', 'board exams'], { 'science': ['physics', 'chemistry', 'biology'], 'homework help': ['homework support'], 'social studies': ['history', 'geography'], 'evs': ['environmental studies'] }),
  // W5 packs 2 (14 Dec, founder's test coaches): high-risk physical subjects.
  skating: m('skating', 'Skating', true, ['skating', 'skate', 'skates', 'skater', 'roller skating', 'inline skating', 'rollerblading'], { 'roller skating': ['quad skating'], 'inline skating': ['inline skates', 'rollerblading'] }),
  martial_arts: m('martial_arts', 'Martial arts', true, ['martial arts', 'karate', 'taekwondo', 'tae kwon do', 'judo', 'kung fu', 'kungfu', 'self-defence', 'self defence', 'self-defense', 'kickboxing', 'kick boxing', 'boxing', 'mma', 'mixed martial arts', 'jiu jitsu', 'jiu-jitsu', 'jujitsu', 'ju jitsu', 'bjj'], { 'karate': [], 'taekwondo': ['tae kwon do'], 'judo': [], 'kung fu': ['kungfu'], 'self-defence': ['self defence', 'self-defense'] }),
  // The V6 subjects: one file per lane, so two lanes never edit the same line.
  ...ARTS_LANGUAGE_MANIFESTS,
  ...SPORT_MANIFESTS,
} satisfies Record<AnyPackCode, PackManifest>;
// Loaders of the V6 courses that are ready. A V6 subject without one is known by name only and shows the general course.
export const LANE_LOADERS: Partial<Record<AnyPackCode, () => Promise<AnyPack>>> = { ...ARTS_LANGUAGE_LOADERS, ...SPORT_LOADERS };
// A held course is registered too, though its file is not in the app (./held.ts): its coach is told why, and a copy that a person has published is shown.
const waiting = (code: AnyPackCode) => (code in ARTS_LANGUAGE_MANIFESTS || code in SPORT_MANIFESTS) && !(code in LANE_LOADERS) && !(PACK_MANIFESTS[code] as PackManifest).held;
/** Every course that is registered, `general` and the held ones included. */
export const ALL_PACK_CODES = (Object.keys(PACK_MANIFESTS) as AnyPackCode[]).filter(c => !waiting(c));
