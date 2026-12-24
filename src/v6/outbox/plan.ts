// The coach's own plan for one class in the outbox. The database keeps the last plan it gets, so a plan written on another phone meanwhile is looked for here first and never written over.
import type { OwnPlan } from '../classes/lesson';
import type { Item, NewItem } from './outbox';

export type PlanData = { session: string; batch: string; plan: OwnPlan; /** The saved version the coach was looking at; 0: none yet. */ base: number };
export type PlanIO = { read: (session: string) => Promise<{ version: number; plan: unknown } | null>; save: (data: PlanData) => Promise<unknown> };

export const planItem = (a: { owner: string; academy: string } & PlanData): NewItem<PlanData> => ({ kind: 'plan', key: a.session, owner: a.owner, academy: a.academy, data: { session: a.session, batch: a.batch, plan: a.plan, base: a.base } });
/** The same content, in whatever order the database gives the fields back. */
const flat = (v: unknown): string => JSON.stringify(v, (_, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
/** The lesson alone, without the coach's words and without the ids of the class it stands beside. */
const lessonIn = (v: unknown): string => { const { own: _own, batchId: _batch, sessionId: _class, ...lesson } = (v ?? {}) as Record<string, unknown>; return flat(lesson); };
/** A class that begins keeps its lesson by itself (pinLesson). Such a first plan holds no words and nothing that is not in ours, so our words go beside it; an added idea or another lesson is somebody's work. */
const keptByApp = (now: { version: number; plan: unknown } | null, data: PlanData): boolean => data.base === 0 && now?.version === 1 && !String((now.plan as OwnPlan | null)?.own ?? '').trim() && lessonIn(now.plan) === lessonIn(data.plan);
export const createPlanSender = (io: PlanIO) => async ({ data, before }: Item<PlanData>) => {
  const now = await io.read(data.session);
  if (now && flat(now.plan) === flat(data.plan)) return;
  if ((now?.version ?? 0) !== data.base && !keptByApp(now, data) && !before.some(b => flat(b.plan) === flat(now?.plan))) throw Object.assign(new Error('The plan changed meanwhile'), { code: 'P0409' });
  await io.save(data);
};
