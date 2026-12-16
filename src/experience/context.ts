// Context Builder (ARCHITECTURE.md section 12, Pipeline A). Each enrichment stage degrades alone: a failure is recorded in
// `degraded` and Today still renders from the persona.
import type { ClassSession } from '../classes/model';
import { localParts } from '../classes/model';
import { getPack, type AgeBand, type ExpertisePack } from '../curriculum';
import { heroCopy, themeFor } from '../identity';
import { coachingGlance, scheduleObservations, type Glance, type Observation } from '../insights';
import { isDeclaredCoachType, type CoachType, type Persona } from '../persona';
import type { Batch } from '../roster/model';
import { buildPlan, nextSession, pickTryThis } from '../teaching';
import type { Behaviour, CoachContext, CoachVariant, Lifecycle, NextSessionView, OperationalItem } from './types';

export type ContextInput = {
  coachId: string; persona: Persona; now: Date; timezone: string;
  batches: Batch[]; sessions: ClassSession[]; holidays: { on_date: string; name: string }[]; studentCount: number;
  behaviour: Behaviour; operational: OperationalItem[]; page: 'none' | 'draft' | 'shared';
  // W2.14 declared coach type: src/persona declaredCoachType(prefs) via the loader (loadPersona); anything else is ignored.
  declaredCoachType?: unknown;
  // W2.3 follow-up (QA M1): the first class taught, when it is older than the loaded schedule window (ISO time or null).
  firstTaughtAt?: string | null;
  // G+1 safety: per-batch age band and equipment once known (studio choices; L2/L7). Absent = unknown = gated.
  batchSafety?: Record<string, BatchSafety>;
};
export type BatchSafety = { ageBand?: AgeBand; equipment?: string[] };

// G+1 safety (P12; same fail-closed rule as the studios, L2 src/space/studio.ts isGated/fitsSafety; L7 gateActivity will
// replace both). A physical pack is gated until BOTH an age band and at least one equipment item are known. Gated: only
// items within the smallest template kit made for every band the pack
// serves (even when the age band alone is known). Ideas must also be coach-supervised. Non-physical packs are unchanged. Nothing falls back to an unsafe item.
const GROUND_LEVEL = ['open floor space', 'mats'];
export function todaySafePack(pack: ExpertisePack, safety: BatchSafety = {}): ExpertisePack {
  if (!pack.physical) return pack;
  const gated = !(safety.ageBand && safety.equipment && safety.equipment.length);
  // The smallest template kit, limited to ground-level items: if a pack's smallest kit were apparatus (a trampoline, a
  // beam), nothing would pass while gated. Fail closed.
  const base = ([...pack.sessionTemplates].sort((a, b) => a.equipment.length - b.equipment.length)[0]?.equipment ?? []).filter(e => GROUND_LEVEL.includes(e));
  // QA #454 r2: a stated kit narrows the gated set (ground level ∩ stated; same rule as L4's #457); empty = unknown.
  const stated = safety.equipment && safety.equipment.length ? safety.equipment : null;
  const kit = gated ? (stated ? base.filter(e => stated.includes(e)) : base) : safety.equipment!;
  const bands = [...new Set([...pack.sessionTemplates, ...pack.activities].flatMap(x => x.ageBands))];
  // QA #454 r2: a known band the pack does not serve (e.g. 13+ for a 3–12 pack) gets nothing, gated or not.
  if (safety.ageBand && !bands.includes(safety.ageBand)) return { ...pack, sessionTemplates: [], activities: [] };
  // QA #454 (P12, agreed in #452): while gated, ALL-AGES content only even when the age band alone is known.
  const fits = (x: { ageBands: AgeBand[]; equipment: string[] }) =>
    (gated ? bands.every(b => x.ageBands.includes(b)) : x.ageBands.includes(safety.ageBand!)) && x.equipment.every(e => kit.includes(e));
  return { ...pack, sessionTemplates: pack.sessionTemplates.filter(fits), activities: pack.activities.filter(a => a.supervised && fits(a)) };
}
// Try This is one idea for the coach, not one batch: it uses a batch's safety only when every active batch of that pack
// shares the same known age band; equipment is what all of them have. Otherwise gated.
function ideaSafety(packCode: string, batchIds: string[], persona: Persona, safety: Record<string, BatchSafety> = {}): BatchSafety {
  const mine = batchIds.filter(id => (persona.batchExpertise[id] ?? persona.primary) === packCode).map(id => safety[id] ?? {});
  if (!mine.length || mine.some(x => !x.ageBand || !x.equipment?.length) || new Set(mine.map(x => x.ageBand)).size !== 1) return {};
  return { ageBand: mine[0].ageBand, equipment: mine[0].equipment!.filter(e => mine.every(x => x.equipment!.includes(e))) };
}

const DAY = 86_400_000;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function sessionLabel(iso: string, timezone: string): string {
  const { date, time } = localParts(iso, timezone);
  const d = new Date(`${date}T12:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${time}`;
}

// VIS-01 #7: the Today next-class line reads "4:00 PM" like the prototype. Only a trailing 24-hour "HH:MM" is rewritten; the
// context keeps the 24-hour label (roadmap, studio and tests use it).
export function clock12(label: string): string {
  return label.replace(/(\d{1,2}):(\d{2})$/, (all, h, m) => {
    const hh = Number(h);
    if (hh > 23 || Number(m) > 59) return all;
    return `${hh % 12 === 0 ? 12 : hh % 12}:${m} ${hh < 12 ? 'AM' : 'PM'}`;
  });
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
  // W2.14 after #447: the declared type is L3's (src/persona isDeclaredCoachType); only its two independent variants apply here.
  return base === 'independent' && isDeclaredCoachType(declared) && (declared === 'home_tutor' || declared === 'part_time') ? declared : base;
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
    const batchPack = todaySafePack(getPack(persona.batchExpertise[s.batch_id] ?? persona.primary), input.batchSafety?.[s.batch_id]);
    const planTitle = batchPack.sessionTemplates.length
      ? attempt<string | null>('plan', degraded, null, () => buildPlan({ pack: batchPack, minutes: Math.min(240, Math.max(10, minutes)), batchId: s.batch_id, sessionId: s.id, ageBand: input.batchSafety?.[s.batch_id]?.ageBand }).title)
      : null;
    return { sessionId: s.id, batchId: s.batch_id, batchName: active.find(b => b.id === s.batch_id)?.name ?? '', startsAt: s.starts_at, date: localParts(s.starts_at, timezone).date, label: sessionLabel(s.starts_at, timezone), minutes, planTitle };
  });
  const ideaRule = ideaSafety(pack.code, active.map(b => b.id), persona, input.batchSafety);
  const idea = attempt('tryThis', degraded, null, () => pickTryThis({ pack: todaySafePack(pack, ideaRule), coachId: input.coachId, date: today, history: input.behaviour.ideas, ageBand: ideaRule.ageBand }));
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
      ? { ...heroCopy({ persona, pack, coachId: input.coachId, date: today, hasClasses: true, language: persona.language }), status: SCHEDULE_UNAVAILABLE }
      : heroCopy({ persona, pack, coachId: input.coachId, date: today, hasClasses: active.length > 0 && next !== null, language: persona.language }),
    tryThis: idea ? { id: idea.id, title: idea.title, minutes: idea.minutes } : null,
    roadmapBatchId: next?.batchId ?? active[0]?.id ?? null,
    glance, observations, classNow, endedToday, degraded,
  };
}
