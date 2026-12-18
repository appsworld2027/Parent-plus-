// Dynamic Experience Engine contracts (ARCHITECTURE.md section 12). Cards are data; the app renders only registered types.
import type { PackCode } from '../curriculum';
import type { CoachTheme, HeroCopy } from '../identity';
import type { Glance, Observation } from '../insights';
import type { CoachType, Persona, Provenance } from '../persona';
import type { IdeaHistory } from '../teaching';

export type CardType = 'celebration' | 'nextClass' | 'addStudents' | 'tryThis' | 'roadmap' | 'page' | 'insight' | 'identity' | 'possibilities'
  // W2.12 (MODULE-CONTRACTS section 6): lifecycle and coach-type cards; `starter` = fixed cards before the first batch.
  | 'welcomeBack' | 'progress' | 'travel' | 'team' | 'glance' | 'students' | 'starter';
export const APPROVED_ACTIONS = ['open:plan', 'open:tryThis', 'open:roadmap', 'open:batch', 'open:page', 'open:sharing', 'open:insights', 'open:possibilities', 'open:studio', 'open:students', 'open:feedback'] as const;
export type ApprovedAction =
  | { type: 'open:plan'; sessionId: string }
  | { type: 'open:tryThis'; activityId: string }
  | { type: 'open:roadmap'; batchId: string }
  | { type: 'open:batch'; batchId: string } // FB18 B: the batch ribbon's Open -> Students > Batches > that batch's detail (lane D)
  | { type: 'open:page' }
  | { type: 'open:sharing' }
  | { type: 'open:insights' }
  | { type: 'open:possibilities' }
  | { type: 'open:studio' }
  | { type: 'open:students' }
  | { type: 'open:feedback' };

export type ExperienceCard = { id: string; type: CardType; version: number; priority: number; title: string;
  description?: string; artworkKey?: string; pack?: PackCode; /* 16.03: the pack this card is about (omit when it is about no pack) */ action?: ApprovedAction; contextRef?: string; expiresAt?: string };

export type Lifecycle = 'new' | 'active' | 'established' | 'returning';
export type OperationalKind = 'attendance_unmarked' | 'update_held' | 'fee_overdue';
export type OperationalItem = { kind: OperationalKind; count: number };
export type DismissMode = 'not_now' | 'fewer';
export type Behaviour = {
  opened: { card: CardType; at: string }[]; dismissed: { card: CardType; until: string }[]; ideas: IdeaHistory;
  celebratedAt?: string; lastSeenAt?: string; daysUsed?: number;
};
export type NextSessionView = { sessionId: string; batchId: string; batchName: string; startsAt: string; date: string; label: string; minutes: number; planTitle: string | null };
// W2.14: the five coach types. home_tutor and part_time are declared variants of independent (prefs.coachType); the
// academy types come from the membership (persona.coachType). Never inferred from anything else.
export type CoachVariant = 'independent' | 'home_tutor' | 'part_time' | 'academy_owner' | 'academy_coach';
export type ContextField = 'profession' | 'coachModel' | 'lifecycle' | 'nextSession' | 'preferences' | 'operational' | 'behaviour';

export type CoachContext = {
  coachId: string; now: Date; timezone: string; today: string;
  profession: PackCode[]; primary: PackCode; coachModel: CoachType; coachVariant?: CoachVariant; lifecycle: Lifecycle;
  persona: Persona; nextSession: NextSessionView | null;
  teaching: { batches: number; studentCount: number; firstBatch?: { id: string; name: string } };
  behaviour: Behaviour; preferences: { themeKey: Persona['themeKey']; avatar: Persona['avatar']; language: Persona['language'] };
  operational: OperationalItem[]; page: 'none' | 'draft' | 'shared';
  provenance: Record<ContextField, Provenance>;
  theme: CoachTheme; hero: HeroCopy;
  tryThis: { id: string; title: string; minutes: number } | null;
  roadmapBatchId: string | null; glance: Glance | null; observations: Observation[];
  // W2.12 stage heroes: a class running now, and whether a class already ended today (academy-local date).
  classNow?: { sessionId: string; batchName: string } | null; endedToday?: boolean;
  degraded: string[];
};

export type CardDefinition = {
  type: CardType; version: number; priority: number; built?: boolean; limit?: number; dismissible?: boolean;
  frequency: { cooldownDays: number; maxPerDay: number };
  eligible(ctx: CoachContext): boolean; relevance(ctx: CoachContext): number;
  build(ctx: CoachContext): ExperienceCard | ExperienceCard[] | null;
};
export type UrgentCard = { kind: OperationalKind; title: string; priority: number };
// W2.12 stage hero (MODULE-CONTRACTS section 6): welcome, students only, pack default, class time, class complete, welcome back.
export type StageKind = 'welcome' | 'studentsOnly' | 'default' | 'classTime' | 'classComplete' | 'welcomeBack';
export type StageHero = { kind: StageKind; eyebrow: string; title: string[]; sub: string; actions?: { label: string; action: ApprovedAction }[] };
// QA M2: `empty` = card types whose source returned nothing (shown as an empty state); `degraded` = context sources that failed.
// FB18 B: the blue batch ribbon at the very top of home once a batch exists (replaces the next-class card). Names only, no child data.
export type BatchRibbon = { batchId: string; name: string; nextLabel?: string; planSessionId?: string };
export type Feed = { ribbon?: BatchRibbon; theme: CoachTheme; primary: PackCode; hero: HeroCopy; stage: StageHero; urgent: UrgentCard[]; sections: ExperienceCard[];
  skipped: { type: CardType; error: string }[]; empty: CardType[]; degraded: string[] };
