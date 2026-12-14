// Context Builder (ARCHITECTURE.md section 12, Pipeline A). Each enrichment stage degrades alone: a failure is recorded in
// `degraded` and Today still renders from the persona.
import type { ClassSession } from '../classes/model';
import { localParts } from '../classes/model';
import { getPack } from '../curriculum';
import { heroCopy, themeFor } from '../identity';
import { coachingGlance, scheduleObservations, type Glance, type Observation } from '../insights';
import type { CoachType, Persona } from '../persona';
import type { Batch } from '../roster/model';
import { buildPlan, nextSession, pickTryThis } from '../teaching';
import type { Behaviour, CoachContext, CoachVariant, Lifecycle, NextSessionView, OperationalItem } from './types';

export type ContextInput = {
  coachId: string; persona: Persona; now: Date; timezone: string;
  batches: Batch[]; sessions: ClassSession[]; holidays: { on_date: string; name: string }[]; studentCount: number;
  behaviour: Behaviour; operational: OperationalItem[]; page: 'none' | 'draft' | 'shared';
  // W2.14 declared coach type (coach_persona.prefs.coachType). TODO(L3 P129, W2.6/W2.14): read it from the persona once
  // src/persona stores the declared type; until then the loader passes the raw prefs value here.
  declaredCoachType?: unknown;
  // W2.3 follow-up (QA M1): the first class taught, when it is older than the loaded schedule window (ISO time or null).
  firstTaughtAt?: string | null;
};

const DAY = 86_400_000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function sessionLabel(iso: string, timezone: string): string {
  const { date, time } = localParts(iso, timezone);
  const d = new Date(`${date}T12:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${time}`;
}

export const SCHEDULE_UNAVAILABLE = 'Your schedule will appear here shortly';
// Academy-local date of an instant; falls back to the UTC date if the timezone cannot be read.
export function localDate(iso: string, timezone: string): string {
  try { return localParts(iso, timezone).date; } catch { return iso.slice(0, 10); }
}

// new: no class taught yet · returning: not seen for 14+ days · established: first class 8+ weeks ago · active: otherwise.
export function lifecycleOf({ sessions, now, lastSeenAt, firstTaughtAt }: { sessions: Pick<ClassSession, 'ends_at' | 'status'>[]; now: Date; lastSeenAt?: string; firstTaughtAt?: string | null }): Lifecycle {
  if (lastSeenAt && now.getTime() - Date.parse(lastSeenAt) >= 14 * DAY) return 'returning';
  const taught = sessions.filter(s => s.status !== 'cancelled' && Date.parse(s.ends_at) <= now.getTime()).map(s => Date.parse(s.ends_at));
  const first = firstTaughtAt ? Date.parse(firstTaughtAt) : NaN;
  if (Number.isFinite(first) && first <= now.getTime()) taught.push(first);
  if (!taught.length) return 'new';
  return now.getTime() - Math.min(...taught) >= 56 * DAY ? 'established' : 'active';
}

// W2.14 adapter: the five coach types. Academy roles come from the membership; home tutor and part-time are declared
// variants of independent. Anything else falls back to the derived type (never a guess).
const VARIANT_OF: Record<CoachType, CoachVariant> = { independent: 'independent', academy_owner: 'academy_owner', academy_employed: 'academy_coach' };
export function coachVariantOf(persona: Pick<Persona, 'coachType'>, declared: unknown): CoachVariant {
  const base = VARIANT_OF[persona.coachType] ?? 'independent';
  return base === 'independent' && (declared === 'home_tutor' || declared === 'part_time') ? declared : base;
}

function attempt<T>(name: string, degraded: string[], fallback: T, fn: () => T): T {
  try { return fn(); } catch { degraded.push(name); return fallback; }
}

export function buildContext(input: ContextInput): CoachContext {
  const { persona, now, timezone } = input;
  const degraded: string[] = [];
  const active = input.batches.filter(b => !b.archived_at);
  const activeIds = new Set(active.map(b => b.id));
  const own = input.sessions.filter(s => activeIds.has(s.batch_id));
  const today = attempt('today', degraded, now.toISOString().slice(0, 10), () => localParts(now.toISOString(), timezone).date);
  const pack = getPack(persona.primary);

  const next = attempt<NextSessionView | null>('nextSession', degraded, null, () => {
    const s = nextSession(own, now);
    if (!s) return null;
    const minutes = Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000);
    const batchPack = getPack(persona.batchExpertise[s.batch_id] ?? persona.primary);
    const planTitle = attempt<string | null>('plan', degraded, null, () => buildPlan({ pack: batchPack, minutes: Math.min(240, Math.max(10, minutes)), batchId: s.batch_id, sessionId: s.id }).title);
    return { sessionId: s.id, batchId: s.batch_id, batchName: active.find(b => b.id === s.batch_id)?.name ?? '', startsAt: s.starts_at, date: localParts(s.starts_at, timezone).date, label: sessionLabel(s.starts_at, timezone), minutes, planTitle };
  });
  const idea = attempt('tryThis', degraded, null, () => pickTryThis({ pack, coachId: input.coachId, date: today, history: input.behaviour.ideas }));
  const glance = attempt<Glance | null>('glance', degraded, null, () => coachingGlance({ batches: input.batches, sessions: input.sessions, now, timezone }));
  const observations = attempt<Observation[]>('observations', degraded, [], () => scheduleObservations({ batches: input.batches, sessions: input.sessions, holidays: input.holidays, now, timezone, batchExpertise: persona.batchExpertise }));
  const lifecycle = attempt<Lifecycle>('lifecycle', degraded, 'new', () => lifecycleOf({ sessions: own, now, lastSeenAt: input.behaviour.lastSeenAt, firstTaughtAt: input.firstTaughtAt }));
  const nowMs = now.getTime();
  const classNow = attempt<CoachContext['classNow']>('classNow', degraded, null, () => {
    const s = own.find(x => x.status !== 'cancelled' && Date.parse(x.starts_at) <= nowMs && nowMs < Date.parse(x.ends_at));
    return s ? { sessionId: s.id, batchName: active.find(b => b.id === s.batch_id)?.name ?? '' } : null;
  });
  const endedToday = attempt('endedToday', degraded, false, () =>
    own.some(x => x.status !== 'cancelled' && Date.parse(x.ends_at) <= nowMs && localParts(x.ends_at, timezone).date === today));
  const declaredLook = persona.provenance.themeKey === 'declared' || persona.provenance.avatar === 'declared';

  return {
    coachId: input.coachId, now, timezone, today,
    profession: persona.expertise, primary: persona.primary, coachModel: persona.coachType,
    coachVariant: coachVariantOf(persona, input.declaredCoachType), lifecycle, persona,
    nextSession: next,
    teaching: { batches: active.length, studentCount: input.studentCount },
    behaviour: input.behaviour,
    preferences: { themeKey: persona.themeKey, avatar: persona.avatar, language: persona.language },
    operational: input.operational, page: input.page,
    provenance: {
      profession: persona.provenance.expertise, coachModel: persona.provenance.coachType, lifecycle: 'observed',
      nextSession: 'observed', preferences: declaredLook ? 'declared' : 'inferred', operational: 'observed', behaviour: 'observed',
    },
    theme: themeFor(persona),
    hero: degraded.includes('nextSession')
      ? { ...heroCopy({ persona, pack, coachId: input.coachId, date: today, hasClasses: true }), status: SCHEDULE_UNAVAILABLE }
      : heroCopy({ persona, pack, coachId: input.coachId, date: today, hasClasses: active.length > 0 && next !== null }),
    tryThis: idea ? { id: idea.id, title: idea.title, minutes: idea.minutes } : null,
    roadmapBatchId: next?.batchId ?? active[0]?.id ?? null,
    glance, observations, classNow, endedToday, degraded,
  };
}
