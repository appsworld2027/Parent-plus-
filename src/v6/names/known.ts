// What the coach has said about how names are written, read once for all screens (05-DECISIONS section 19). No picture and no component: also Today's one-tap approval and the class sheets use it.
import { supabase } from '../../auth/client';
import { forgetNames } from '../../shared/childNames';
import { NOTHING_KNOWN, loadSpellings, type Spellings } from '../../shared/ownSpelling';

type Client = Parameters<typeof loadSpellings>[0];
/** The last read answers of an academy, for the next screen. */
export const lastSpellings = new Map<string, Spellings>();
const reading = new Map<string, Promise<Spellings>>(); let era = 0;
/** Signed out: nothing of it stays, also not what is still on its way. */
export const forgetSpellings = () => { era++; lastSpellings.clear(); reading.clear(); forgetNames(); };
/** Reads them; from then on the name check knows them. Two screens that ask at once share one request. */
export function readSpellings(academy: string): Promise<Spellings> {
  const now = reading.get(academy); if (now) return now; const mine = era;
  const read = loadSpellings(supabase as unknown as Client, academy).then(s => { if (mine !== era) { forgetNames(); return s; } lastSpellings.set(academy, s); return s; }).finally(() => { if (reading.get(academy) === read) reading.delete(academy); });
  reading.set(academy, read); return read;
}
const SHORT_MS = 2500;
/** Just before something is changed or sent: the newest answers, or what is known when they do not come at once (`fresh` false). The database has the last word in any case. */
export async function newestSpellings(academy: string): Promise<{ s: Spellings; fresh: boolean }> {
  const known = () => ({ s: lastSpellings.get(academy) ?? NOTHING_KNOWN, fresh: false }); if (!academy || !supabase) return known(); let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>(done => { timer = setTimeout(() => done(null), SHORT_MS); });
  try { const s = await Promise.race([readSpellings(academy), late]); return s && !s.unread ? { s, fresh: true } : known(); } catch { return known(); } finally { clearTimeout(timer); }
}
