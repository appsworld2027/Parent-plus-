// Who else teaches here, for the class rows, Feedback and Home. Not known is never "nobody" (P413, B1): the last list this coach read in this academy counts, else it is asked once more, else it stays not known.
import { seen } from '../shell/seen';
import { todayKey, type TodayRows } from '../today/model';
import { loadTeam, type Team } from '../today/team';

/** How long the classes wait for the staff list once they are there themselves; twice that when no list was ever known. */
export const STAFF_MS = 1000;
type Known = { team: Team; /** When it was asked for. */ at: number };
// In memory only, by coach and academy, and empty after signing out: also of an answer that comes later.
const known = new Map<string, Known>(); let turn = 0;
seen.onForget(() => { turn++; known.clear(); });

type Who = { academyId: string; userId: string; timezone: string; now: Date; /** The other reads. */ classes: Promise<unknown> };
/** The groups of the others. undefined: not known. */
export const whoTeaches = async ({ client, ...who }: Who & { client: Parameters<typeof loadTeam>[0] }): Promise<string[] | undefined> => (await teamKnown({ ...who, read: () => loadTeam(client, who.academyId, who.userId) }))?.theirs;
export async function teamKnown({ read, academyId, userId, timezone, now, classes }: Who & { /** One request for the staff list. */ read: () => Promise<Team> }): Promise<Team | undefined> {
  const key = `${userId}|${academyId}`, mine = turn;
  const ask = () => read().then(team => { if (mine === turn) known.set(key, { team, at: now.getTime() }); return team; });
  /** The later one of what was read here and what Home read. */
  const last = (): Team | undefined => {
    if (mine !== turn) return undefined;
    const own = known.get(key), home = seen.peek<TodayRows>(todayKey(academyId, timezone), { outdated: true });
    return home?.team && (!own || Date.parse(home.teach.now ?? '') > own.at) ? home.team : own?.team;
  };
  /** null: refused, or no answer in time. */
  const inTime = (work: Promise<Team>) => new Promise<Team | null>(done => {
    let timer: ReturnType<typeof setTimeout> | undefined, over = false; const end = (x: Team | null) => { over = true; clearTimeout(timer); done(x); }, wait = () => { if (!over) timer = setTimeout(end, STAFF_MS, null); };
    work.then(end, () => end(null)); classes.then(wait, wait);
  });
  const first = ask(), said = await inTime(first) ?? last(); if (said || mine !== turn) return said;
  const second = ask(); return await inTime(Promise.race([first.catch(() => second), second.catch(() => first)])) ?? last();
}
