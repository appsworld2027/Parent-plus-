// S-46: unsent device drafts stay locked to their coach for 7 days. The device has one active draft slot per kind; when a different coach
// signs in, the previous coach's unexpired draft is PARKED under a key that carries that coach's id (never readable through the normal slot),
// and handed back when that coach signs in again. Expired drafts are deleted. An unreadable draft is left alone: the readers already refuse it.
import type { StorageDriver } from './storage';
import { voiceDraftLock } from './flows';

type Parsed = { owner: string; savedAt: string } | null;
const SAFE_OWNER = /^[a-zA-Z0-9-]{1,100}$/;
export async function rotateDraftSlot(storage: StorageDriver, o: { key: string; userId: string; now: number; parse: (raw: string | null) => Parsed }): Promise<void> {
  const { key, userId, now, parse } = o;
  if (!SAFE_OWNER.test(userId)) return;
  const parkedKey = (owner: string) => `${key}.parked.${owner}`;
  const read = async (k: string): Promise<{ raw: string | null; draft: Parsed }> => {
    const raw = await storage.getItem(k); let draft: Parsed = null;
    try { draft = parse(raw); } catch { draft = null; }
    return { raw, draft };
  };
  const main = await read(key);
  if (main.draft && voiceDraftLock(main.draft.savedAt, now) === 'expired') { await storage.removeItem(key); main.draft = null; main.raw = null; }
  else if (main.draft && main.draft.owner !== userId && SAFE_OWNER.test(main.draft.owner)) {
    await storage.setItem(parkedKey(main.draft.owner), main.raw as string); await storage.removeItem(key); main.draft = null; main.raw = null;
  }
  const parked = await read(parkedKey(userId));
  if (!parked.draft) return;
  if (voiceDraftLock(parked.draft.savedAt, now) === 'expired') { await storage.removeItem(parkedKey(userId)); return; }
  if (!main.draft && main.raw === null) { await storage.setItem(key, parked.raw as string); await storage.removeItem(parkedKey(userId)); }
}
