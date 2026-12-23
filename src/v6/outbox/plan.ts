// The coach's own plan for one class in the outbox. The database keeps the last plan it gets, so a plan written on another phone meanwhile is looked for here first and never written over.
import type { OwnPlan } from '../classes/lesson';
import type { Item, NewItem } from './outbox';

export type PlanData = { session: string; batch: string; plan: OwnPlan; /** The saved version the coach was looking at; 0: none yet. */ base: number };
export type PlanIO = { read: (session: string) => Promise<{ version: number; plan: unknown } | null>; save: (data: PlanData) => Promise<unknown> };

export const planItem = (a: { owner: string; academy: string } & PlanData): NewItem<PlanData> => ({ kind: 'plan', key: a.session, owner: a.owner, academy: a.academy, data: { session: a.session, batch: a.batch, plan: a.plan, base: a.base } });
/** The same content, in whatever order the database gives the fields back. */
const flat = (v: unknown): string => JSON.stringify(v, (_, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
export const createPlanSender = (io: PlanIO) => async ({ data, before }: Item<PlanData>) => {
  const now = await io.read(data.session);
  if (now && flat(now.plan) === flat(data.plan)) return;
  if ((now?.version ?? 0) !== data.base && !before.some(b => flat(b.plan) === flat(now?.plan))) throw Object.assign(new Error('The plan changed meanwhile'), { code: 'P0409' });
  await io.save(data);
};
