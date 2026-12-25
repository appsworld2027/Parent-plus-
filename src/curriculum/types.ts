// Course & Curriculum Engine contracts (docs/product/coach-v4plus/04-EXPERTISE-PACKS.md). Content only; no IO.
// W0 launch packs + fallback, and the nine later packs (W5; loaded lazily through registry.ts / loader.ts).
export type PackCode = 'drawing' | 'phonetics' | 'gymnastics' | 'general'
  | 'football' | 'dance' | 'music' | 'chess' | 'maths' | 'storytelling' | 'yoga' | 'handwriting' | 'tuition'
  | 'skating' | 'martial_arts'
  // V6 subjects (src/onboarding/v6Subjects.ts) that get a course of their own; until it is registered the coach sees `general`.
  | 'painting' | 'craft' | 'calligraphy' | 'sketching' | 'spoken_english' | 'hindi' | 'singing'
  | 'swimming' | 'cricket' | 'badminton' | 'tennis' | 'basketball';
export type AccentKey = 'peach' | 'lavender' | 'mint' | 'gold' | 'rose' | 'sky';
export type AgeBand = '3-5' | '6-8' | '9-12' | '13+';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type StageKind = 'warmup' | 'main' | 'explore' | 'close';

// The course library (docs/product/coach-v6/06-CONTENT-LIBRARY.md section 9). The 13 coach types of 01-PRODUCT-SPEC section 2: worked out from
// facts, never asked (V6-R-36). Journey stages are the 12 of section 3. Places reuse the words of a coach's teaching mode.
export const COACH_TYPE_IDS = ['independent', 'invited', 'existing_timetable', 'new_no_students', 'multi_batch', 'home_tutor', 'part_time', 'full_time',
  'academy_owner', 'academy_admin', 'assistant', 'multi_location', 'returning'] as const;
export type CoachTypeId = (typeof COACH_TYPE_IDS)[number];
export const JOURNEY_STAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type JourneyStage = (typeof JOURNEY_STAGES)[number];
export const PLACE_TYPES = ['at_home', 'learner_home', 'studio', 'school', 'hall', 'ground', 'court', 'pool', 'rink', 'online'] as const;
export type PlaceType = (typeof PLACE_TYPES)[number];
/** Who an item is for. A tag left out means "fits everyone"; an empty list is an error. Age, level, minutes, equipment and supervision stay fields of the item. */
export type ItemTags = {
  /** Keys of the course's `specialisations` in its manifest. */ specialisations?: string[];
  /** An id of src/library/data/media.json. Left out = the subject's neutral picture. */ pictureId?: string;
  coachTypes?: CoachTypeId[]; stages?: JourneyStage[]; placeTypes?: PlaceType[];
  /** Coach-type lines only: the courses the line is about. */ courses?: PackCode[];
};
/** One line for one coach type. `goTo` is the V6 screen id it opens. */
export type CoachTypeLine = { id: string; title: string; text: string; goTo?: string; tags?: ItemTags };
/** One file per coach type: src/library/data/coach-types/<coachType>.en.json. The first fitting next action wins. */
export type CoachTypeEntry = {
  coachType: CoachTypeId; version: number; label: string;
  nextActions: CoachTypeLine[]; tips: CoachTypeLine[]; growthIdeas: CoachTypeLine[]; emptyStates: (CoachTypeLine & { place: string })[];
};

export type Stage = { kind: StageKind; title: string; weight: number; steps: string[] };
export type SessionTemplate = {
  id: string; title: string; objective: string; stages: Stage[]; materials: string[];
  observe: string[]; ageBands: AgeBand[]; levels: Level[]; equipment: string[]; tags?: ItemTags;
};
export type Activity = {
  id: string; title: string; minutes: number; objective: string; preparation: string[]; steps: string[];
  easier: string; harder: string; ageBands: AgeBand[]; equipment: string[]; supervised: boolean;
  /** Left out = every level. */ levels?: Level[]; tags?: ItemTags;
};
export type RoadmapWeek = { theme: string; templateIds: string[] };
export type Roadmap = { id: string; title: string; ageBands: AgeBand[]; levels?: Level[]; weeks: RoadmapWeek[]; tags?: ItemTags };
/** Words a coach can choose for feedback about one observation dimension. About the work seen, never a judgement or a promise. */
export type FeedbackWords = { id: string; dimension: string; words: string[]; tags?: ItemTags };
/** A question parents ask, a tip or a growth idea for this course. */
export type CourseLine = { id: string; title: string; text: string; tags?: ItemTags };
/** One small thing a child can do at home after class, as a parent reads it (V6-SCR-27 "Try at home"). No coach, kit or trained adult is there: packs/words.ts checks it more strictly. `skills`: things this course observes. */
export type HomeTask = { id: string; text: string; ageBands: AgeBand[]; skills: string[] };
export type Opportunities = {
  weekend: string[]; oneToOne: string; short: string[]; seasonal: { months: number[]; idea: string }[];
  advanced: string; onlineAllowed: boolean; complementary: string[];
};
export type ExpertisePack = {
  code: PackCode; version: number; label: string;
  /** Set in the manifest: why nobody may see this course yet. Its coach gets the general course until a named person has read and published it (library_course_publish). */ held?: string;
  keywords: string[]; specialisations: Record<string, string[]>; physical: boolean;
  theme: { accent: AccentKey; mood: string[] }; avatarProps: string[];
  copy: { headlines: [string, string][]; roadmapTitle: string; monthTheme: string };
  sessionTemplates: SessionTemplate[]; activities: Activity[]; roadmaps: Roadmap[];
  observationDimensions: string[];
  faqDefaults: { learn: string; bring: string };
  opportunities: Opportunities;
  /** Kit every class of this subject has, such as a soft ball in football. Until the coach says what they have, items that need no more than this, mats and floor space may be shown. */ basicKit?: string[];
  // Optional library content (V6): a course without them shows what it always did.
  feedbackWords?: FeedbackWords[]; parentQuestions?: CourseLine[]; tips?: CourseLine[]; growthIdeas?: CourseLine[]; homeTasks?: HomeTask[];
  welcomeKit: { bring: string[]; howClassesRun: string };
  // reviewRequired (QA #484 M2, D-V4P-L7-10): a qualified human coach must review this pack before G+1 (advisory until then).
  review: { reviewer: string; date: string; safetyChecked: boolean; reviewRequired?: boolean };
};
export type Classification = { code: PackCode; specialisation?: string; score: number };
