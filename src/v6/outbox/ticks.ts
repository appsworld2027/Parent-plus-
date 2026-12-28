// "We did it" beside an activity, in the outbox (V6.6-CHG-43). The last tap on an activity of a class is the one that counts; saying the same twice changes nothing on the server.
import { refusalOf, type Item, type NewItem } from './outbox';

export type TickData = { session: string; activity: { key: string; /** Its title on that day. */ name: string }; done: boolean };
export const tickItem = (a: { owner: string; academy: string } & TickData): NewItem<TickData> => ({ kind: 'tick', key: `${a.session} ${a.activity.key}`, owner: a.owner, academy: a.academy, data: { session: a.session, activity: { key: a.activity.key, name: a.activity.name }, done: a.done } });
/** A refusal goes to `lost` and leaves the phone: the class is gone, or this server does not know ticks yet. Nobody is asked to put a tick right later. */
export const createTickSender = (save: (data: TickData) => Promise<unknown>, lost: (data: TickData, error: unknown) => void) => async ({ data }: Item<TickData>) => {
  try { await save(data); } catch (error) { if (!refusalOf(error)) throw error; lost(data, error); }
};
/** The keys that show a tick: what the server has, and over it what waits here. */
export function tickedNow(saved: readonly string[], waiting: readonly Item<TickData>[], academy: string, session: string): Set<string> {
  const now = new Set(saved); for (const i of waiting) if (!i.refused && i.academy === academy && i.data.session === session) { if (i.data.done) now.add(i.data.activity.key); else now.delete(i.data.activity.key); } return now;
}
