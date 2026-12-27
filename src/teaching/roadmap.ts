// Module M13 monthly roadmap (requirements 13.01–13.07). Real sessions in the next 28 days, grouped into four pack themes.
import { localParts, type ClassSession } from '../classes/model';
import { textGuardError, type AgeBand, type ExpertisePack, type Level, type PackCode, type Roadmap } from '../curriculum/lessons';
import { buildPlan, type SafetyInput, type SessionPlan } from './planner';

export type RoadmapSession = { sessionId: string; date: string; time: string; label: string; minutes: number; templateId: string };
export type RoadmapPlanWeek = { theme: string; templateIds: string[]; sessions: RoadmapSession[] };
// unavailable 'age': the pack has no roadmap made for the group's age band (13.06): weeks are empty, never another age's roadmap.
export type MonthRoadmap = { batchId: string; pack: PackCode; variantId: string; curriculumVersion: number; title: string; weeks: RoadmapPlanWeek[]; unavailable?: 'age' };
export type RoadmapInput = { pack: ExpertisePack; batchId: string; sessions: ClassSession[]; now: Date; timezone: string; ageBand?: AgeBand; level?: Level };
export type RoadmapEdit =
  | { kind: 'rename'; week: number; theme: string }
  | { kind: 'reorder'; from: number; to: number }
  | { kind: 'replace'; week: number; withWeek: number };

const DAY = 86_400_000, WEEKS = 4;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const label = (date: string, time: string) => { const d = new Date(`${date}T12:00:00Z`); return `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} · ${time}`; };

// 13.06: the most specific variant for the age band and level; roadmaps without levels fit any level.
// The age band is a HARD filter (safety, P12): with no roadmap made for that age the answer is null, never another age's
// roadmap. Level stays a preference within the age-fitting roadmaps.
export function chooseVariant(pack: ExpertisePack, ageBand?: AgeBand, level?: Level): Roadmap | null {
  if (!pack.roadmaps.length) throw new Error(`The ${pack.label} pack has no roadmap.`);
  const forAge = pack.roadmaps.filter(r => !ageBand || r.ageBands.includes(ageBand));
  if (!forAge.length) return null;
  const fits = forAge.filter(r => !level || !r.levels || r.levels.includes(level));
  const score = (r: Roadmap) => (level && r.levels?.includes(level) ? 2 : 0) + (ageBand && r.ageBands.length === 1 ? 1 : 0);
  return [...(fits.length ? fits : forAge)].sort((a, b) => score(b) - score(a))[0];
}

const assign = (weeks: RoadmapPlanWeek[]): RoadmapPlanWeek[] => weeks.map(w => ({
  ...w, templateIds: [...w.templateIds], sessions: w.sessions.map((s, i) => ({ ...s, templateId: w.templateIds[i % w.templateIds.length] })),
}));

export function buildRoadmap(input: RoadmapInput): MonthRoadmap {
  const variant = chooseVariant(input.pack, input.ageBand, input.level);
  if (!variant) return { batchId: input.batchId, pack: input.pack.code, variantId: '', curriculumVersion: input.pack.version, title: input.pack.copy.roadmapTitle, weeks: [], unavailable: 'age' };
  const from = input.now.getTime();
  const own = input.sessions
    .filter(s => s.batch_id === input.batchId && s.status !== 'cancelled' && Date.parse(s.starts_at) > from && Date.parse(s.starts_at) <= from + WEEKS * 7 * DAY)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const weeks: RoadmapPlanWeek[] = Array.from({ length: WEEKS }, (_, k) => {
    const w = variant.weeks[Math.min(k, variant.weeks.length - 1)];
    return { theme: w.theme, templateIds: [...w.templateIds], sessions: [] };
  });
  for (const s of own) {
    const k = Math.min(WEEKS - 1, Math.floor((Date.parse(s.starts_at) - from) / (7 * DAY)));
    const { date, time } = localParts(s.starts_at, input.timezone);
    weeks[k].sessions.push({ sessionId: s.id, date, time, label: label(date, time), minutes: Math.round((Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60_000), templateId: '' });
  }
  return { batchId: input.batchId, pack: input.pack.code, variantId: variant.id, curriculumVersion: input.pack.version, title: input.pack.copy.roadmapTitle, weeks: assign(weeks) };
}

// 13.05: a roadmap row opens its plan. On a physical pack the G+1 gate applies (lane L4): pass the coach's age group and
// kit; a row they rule out (or any apparatus row while they are unknown) throws "Supervise closely: …", never an unsafe plan.
export function planForRoadmapSession(roadmap: MonthRoadmap, sessionId: string, pack: ExpertisePack, safety: SafetyInput = {}): SessionPlan | null {
  const row = roadmap.weeks.flatMap(w => w.sessions).find(s => s.sessionId === sessionId);
  if (!row) return null;
  return buildPlan({ pack, minutes: Math.min(240, Math.max(10, row.minutes)), templateId: row.templateId, batchId: roadmap.batchId, sessionId, ageBand: safety.ageBand, equipment: safety.equipment });
}

export function editRoadmap(roadmap: MonthRoadmap, edit: RoadmapEdit, pack?: ExpertisePack): MonthRoadmap {
  const weeks = roadmap.weeks.map(w => ({ ...w, templateIds: [...w.templateIds], sessions: w.sessions.map(s => ({ ...s })) }));
  const check = (i: number) => { if (!Number.isInteger(i) || i < 0 || i >= weeks.length) throw new Error('That week is not in this roadmap.'); };
  if (edit.kind === 'rename') {
    check(edit.week);
    const theme = edit.theme.trim();
    if (!theme) throw new Error('A theme cannot be empty.');
    const e = textGuardError(theme); if (e) throw new Error(`This theme ${e}.`);
    weeks[edit.week].theme = theme.slice(0, 60);
    return { ...roadmap, weeks };
  }
  if (edit.kind === 'reorder') {
    check(edit.from); check(edit.to);
    const content = weeks.map(w => ({ theme: w.theme, templateIds: w.templateIds }));
    const [moved] = content.splice(edit.from, 1); content.splice(edit.to, 0, moved);
    return { ...roadmap, weeks: assign(weeks.map((w, i) => ({ ...w, ...content[i] }))) };
  }
  check(edit.week);
  const variant = pack?.roadmaps.find(r => r.id === roadmap.variantId);
  const source = variant?.weeks[edit.withWeek] ?? roadmap.weeks[edit.withWeek];
  if (!source) throw new Error('That week is not in this roadmap.');
  weeks[edit.week] = { ...weeks[edit.week], theme: source.theme, templateIds: [...source.templateIds] };
  return { ...roadmap, weeks: assign(weeks) };
}
