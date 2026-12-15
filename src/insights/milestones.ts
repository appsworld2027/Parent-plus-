// Requirements 5.07 and 15.09: milestones from real events only (classes actually taught, parents actually connected).
// Never from projections and never a completion score or "x% to next". Pure: `now` is passed in.
import { localParts, type ClassSession } from '../classes/model';

export type Milestone = { key: string; title: string; reachedOn: string };
export type MilestoneInput = {
  sessions: Pick<ClassSession, 'starts_at' | 'status'>[]; parentConnections: { connected_at: string }[]; now: Date; timezone?: string;
};
const CLASS_COUNTS = [10, 25, 50, 100, 250, 500];

export function milestones(input: MilestoneInput): Milestone[] {
  const now = input.now.getTime();
  const day = (iso: string) => input.timezone ? localParts(iso, input.timezone).date : iso.slice(0, 10);
  const taught = input.sessions
    .filter(s => s.status === 'completed' && Date.parse(s.starts_at) <= now)
    .map(s => s.starts_at).sort((a, b) => Date.parse(a) - Date.parse(b));
  const out: Milestone[] = [];
  if (taught.length) out.push({ key: 'first_class', title: 'First class taught', reachedOn: day(taught[0]) });
  for (const n of CLASS_COUNTS) if (taught.length >= n) out.push({ key: `classes_${n}`, title: `${n} classes taught`, reachedOn: day(taught[n - 1]) });
  const parents = input.parentConnections.map(p => p.connected_at).filter(t => Date.parse(t) <= now).sort((a, b) => Date.parse(a) - Date.parse(b));
  if (parents.length) out.push({ key: 'first_parent', title: 'First parent connected', reachedOn: day(parents[0]) });
  return out.sort((a, b) => a.reachedOn.localeCompare(b.reachedOn) || CLASS_ORDER(a.key) - CLASS_ORDER(b.key));
}
const CLASS_ORDER = (key: string) => key === 'first_class' ? 0 : key.startsWith('classes_') ? Number(key.slice(8)) : 10_000;
