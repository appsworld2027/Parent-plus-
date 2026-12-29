// The coach's own plan for one class in the outbox. A plan written on another phone meanwhile is looked for here first, and the write itself names the version it goes over: nothing is written over unseen.
import type { OwnPlan } from '../classes/lesson';
import type { Item, NewItem } from './outbox';

export type PlanData = { session: string; batch: string; plan: OwnPlan; /** The saved version the coach was looking at; 0: none yet. */ base: number };
export type PlanIO = { read: (session: string) => Promise<{ version: number; plan: unknown } | null>; /** Writes only over the version `read` (0: none yet). false: it changed since. */ save: (data: PlanData, read: number) => Promise<boolean> };

export const planItem = (a: { owner: string; academy: string } & PlanData): NewItem<PlanData> => ({ kind: 'plan', key: a.session, owner: a.owner, academy: a.academy, data: { session: a.session, batch: a.batch, plan: a.plan, base: a.base } });
/** The same content, in whatever order the database gives the fields back. */
const flat = (v: unknown): string => JSON.stringify(v, (_, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
/** The lesson alone, without the coach's words and without the ids of the class it stands beside. */
const lessonIn = (v: unknown): string => { const { own: _own, batchId: _batch, sessionId: _class, ...lesson } = (v ?? {}) as Record<string, unknown>; return flat(lesson); };
/** A class that begins keeps its lesson by itself (pinLesson). Such a first plan holds no words and nothing that is not in ours, so our words go beside it; an added idea or another lesson is somebody's work. */
const keptByApp = (now: { version: number; plan: unknown } | null, data: PlanData): boolean => data.base === 0 && now?.version === 1 && !String((now.plan as OwnPlan | null)?.own ?? '').trim() && (!hasLesson(data.plan) || lessonIn(now.plan) === lessonIn(data.plan));
const hasLesson = (v: unknown) => !!(v as OwnPlan | null)?.stages?.length;
/** Words that were kept without a lesson, because nobody could say which one (QA-DEF-15088), go beside the one the app kept meanwhile; they never take it away, nor the one the app put beside earlier words as the same version. */
const beside = (now: { version: number; plan: unknown } | null, data: PlanData): PlanData => { const there = now?.plan as OwnPlan | null | undefined; return !hasLesson(data.plan) && hasLesson(there) && (data.base === 0 ? ['', data.plan.own ?? ''].includes(there!.own ?? '') : now!.version === data.base) ? { ...data, plan: { ...there!, own: data.plan.own } } : data; };
export const createPlanSender = (io: PlanIO) => async ({ data, before }: Item<PlanData>) => {
  for (let i = 0; i < 3; i++) { // changed between the look and the write: look again, and judge what is there now
    const now = await io.read(data.session), read = now?.version ?? 0, ours = beside(now, data);
    if (now && flat(now.plan) === flat(ours.plan)) return;
    if (read !== data.base && !keptByApp(now, data) && !before.some(b => flat(b.plan) === flat(now?.plan))) break;
    if (await io.save(ours, read)) return;
  }
  throw Object.assign(new Error('The plan changed meanwhile'), { code: 'P0409' });
};
