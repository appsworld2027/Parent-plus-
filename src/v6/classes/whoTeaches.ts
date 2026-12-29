// Which groups another coach teaches, for the class rows. Not known is never "nobody" (P413, B1): the last list this coach read in this academy counts, else it is asked once more, else it stays not known.
import { seen } from '../shell/seen';
import { todayKey, type TodayRows } from '../today/model';
import { loadTeam } from '../today/team';

/** How long the classes wait for the staff list once they are there themselves; twice that when no list was ever known. */
export const STAFF_MS = 1000;
type Known = { theirs: string[]; /** When it was asked for. */ at: number };
// In memory only, by coach and academy, and empty after signing out: also of an answer that comes later.
const known = new Map<string, Known>(); let turn = 0;
seen.onForget(() => { turn++; known.clear(); });

export async function whoTeaches({ client, academyId, userId, timezone, now, classes }: { client: Parameters<typeof loadTeam>[0]; academyId: string; userId: string; timezone: string; now: Date; /** The other reads. */ classes: Promise<unknown> }): Promise<string[] | undefined> {
  const key = `${userId}|${academyId}`, mine = turn;
  const ask = () => loadTeam(client, academyId, userId).then(({ theirs }) => { if (mine === turn) known.set(key, { theirs, at: now.getTime() }); return theirs; });
  /** The later one of what was read here and what Home read. */
  const last = (): string[] | undefined => {
    if (mine !== turn) return undefined;
    const own = known.get(key), home = seen.peek<TodayRows>(todayKey(academyId, timezone), { outdated: true });
    return home?.team && (!own || Date.parse(home.teach.now ?? '') > own.at) ? home.team.theirs : own?.theirs;
  };
  /** null: refused, or no answer in time. */
  const inTime = (work: Promise<string[]>) => new Promise<string[] | null>(done => {
    let timer: ReturnType<typeof setTimeout> | undefined, over = false; const end = (x: string[] | null) => { over = true; clearTimeout(timer); done(x); }, wait = () => { if (!over) timer = setTimeout(end, STAFF_MS, null); };
    work.then(end, () => end(null)); classes.then(wait, wait);
  });
  const first = ask(), said = await inTime(first) ?? last(); if (said || mine !== turn) return said;
  const second = ask(); return await inTime(Promise.race([first.catch(() => second), second.catch(() => first)])) ?? last();
}
