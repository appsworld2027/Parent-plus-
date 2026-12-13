// Dynamic Experience Engine contracts (ARCHITECTURE.md section 12). Cards are data; the app renders only registered types.
import type { PackCode } from '../curriculum';
import type { CoachTheme, HeroCopy } from '../identity';
import type { Glance, Observation } from '../insights';
import type { CoachType, Persona, Provenance } from '../persona';
import type { IdeaHistory } from '../teaching';

export type CardType = 'celebration' | 'nextClass' | 'addStudents' | 'tryThis' | 'roadmap' | 'page' | 'insight' | 'identity' | 'possibilities';
export const APPROVED_ACTIONS = ['open:plan', 'open:tryThis', 'open:roadmap', 'open:page', 'open:insights', 'open:possibilities', 'open:studio'] as const;
export type ApprovedAction =
  | { type: 'open:plan'; sessionId: string }
  | { type: 'open:tryThis'; activityId: string }
  | { type: 'open:roadmap'; batchId: string }
  | { type: 'open:page' }
  | { type: 'open:insights' }
  | { type: 'open:possibilities' }
  | { type: 'open:studio' };

export type ExperienceCard = { id: string; type: CardType; version: number; priority: number; title: string;
  description?: string; artworkKey?: string; action?: ApprovedAction; contextRef?: string; expiresAt?: string };

export type Lifecycle = 'new' | 'active' | 'established' | 'returning';
export type OperationalKind = 'attendance_unmarked' | 'update_held' | 'fee_overdue';
export type OperationalItem = { kind: OperationalKind; count: number };
export type DismissMode = 'not_now' | 'fewer';
export type Behaviour = {
  opened: { card: CardType; at: string }[]; dismissed: { card: CardType; until: string }[]; ideas: IdeaHistory;
  celebratedAt?: string; lastSeenAt?: string; daysUsed?: number;
};
export type NextSessionView = { sessionId: string; batchId: string; batchName: string; startsAt: string; date: string; label: string; minutes: number; planTitle: string | null };
export type ContextField = 'profession' | 'coachModel' | 'lifecycle' | 'nextSession' | 'preferences' | 'operational' | 'behaviour';

export type CoachContext = {
  coachId: string; now: Date; timezone: string; today: string;
  profession: PackCode[]; primary: PackCode; coachModel: CoachType; lifecycle: Lifecycle;
  persona: Persona; nextSession: NextSessionView | null;
  teaching: { batches: number; studentCount: number };
  behaviour: Behaviour; preferences: { themeKey: Persona['themeKey']; avatar: Persona['avatar']; language: Persona['language'] };
  operational: OperationalItem[]; page: 'none' | 'draft' | 'shared';
  provenance: Record<ContextField, Provenance>;
  theme: CoachTheme; hero: HeroCopy;
  tryThis: { id: string; title: string; minutes: number } | null;
  roadmapBatchId: string | null; glance: Glance | null; observations: Observation[];
  degraded: string[];
};

export type CardDefinition = {
  type: CardType; version: number; priority: number; built?: boolean; limit?: number; dismissible?: boolean;
  frequency: { cooldownDays: number; maxPerDay: number };
  eligible(ctx: CoachContext): boolean; relevance(ctx: CoachContext): number;
  build(ctx: CoachContext): ExperienceCard | ExperienceCard[] | null;
};
export type UrgentCard = { kind: OperationalKind; title: string; priority: number };
export type Feed = { theme: CoachTheme; hero: HeroCopy; urgent: UrgentCard[]; sections: ExperienceCard[]; skipped: { type: CardType; error: string }[] };
