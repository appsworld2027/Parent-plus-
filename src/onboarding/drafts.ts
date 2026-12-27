// Onboarding v2 (addendum A12, R25): auto-save of wizard values per signed-in user. Pure factory: storage and clock are injected
// (the device binding is in draftsDevice.ts). 24-hour expiry, cleared on sign-out and completion, never stores a password or other secret,
// and a blocked or broken storage is a quiet "no draft". Fictional data only in tests; a draft holds form values, not child data.
export type DraftStorage = { getItem(key: string): Promise<string | null>; setItem(key: string, value: string): Promise<void>; removeItem(key: string): Promise<void> };
export type DraftValues = Record<string, unknown>;
export type Draft = { step: number; values: DraftValues; savedAt: number };

export const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
export const DRAFT_MAX_CHARS = 20_000;
export const DRAFT_KEY_PREFIX = 'parentplus.onb.draft.v1.';
const INDEX_KEY = `${DRAFT_KEY_PREFIX}index`;
const SECRET_KEY = /pass|secret|otp|token|pin$|credential/i;

function scrub(v: unknown, depth = 0): unknown {
  if (v === null || ['string', 'number', 'boolean'].includes(typeof v)) return v;
  if (depth > 4) return undefined;
  if (Array.isArray(v)) return v.map(x => scrub(x, depth + 1)).filter(x => x !== undefined);
  if (typeof v === 'object') { const o: DraftValues = {}; for (const [k, x] of Object.entries(v as DraftValues)) { if (SECRET_KEY.test(k)) continue; const s = scrub(x, depth + 1); if (s !== undefined) o[k] = s; } return o; }
  return undefined;
}

export function createOnboardingDrafts(storage: DraftStorage, now: () => number = Date.now) {
  const keyFor = (userId: string) => `${DRAFT_KEY_PREFIX}${userId}`;
  const okId = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 200 && id !== 'index';
  async function readIndex(): Promise<string[]> { try { const r = JSON.parse((await storage.getItem(INDEX_KEY)) ?? '[]'); return Array.isArray(r) ? r.filter(okId) : []; } catch { return []; } }
  async function drop(userId: string) { try { await storage.removeItem(keyFor(userId)); } catch { /* blocked storage: nothing more to do */ } }
  return {
    async save(userId: string, step: number, values: DraftValues): Promise<boolean> {
      if (!okId(userId) || !Number.isInteger(step) || step < 1 || step > 3) return false;
      try {
        const body = JSON.stringify({ v: 1, savedAt: now(), step, values: scrub(values) ?? {} });
        if (body.length > DRAFT_MAX_CHARS) return false;
        await storage.setItem(keyFor(userId), body);
        const idx = await readIndex(); if (!idx.includes(userId)) await storage.setItem(INDEX_KEY, JSON.stringify([...idx, userId]));
        return true;
      } catch { return false; }
    },
    async load(userId: string): Promise<Draft | null> {
      if (!okId(userId)) return null;
      try {
        const raw = await storage.getItem(keyFor(userId)); if (raw === null) return null;
        let d: { v?: unknown; savedAt?: unknown; step?: unknown; values?: unknown };
        try { d = JSON.parse(raw); } catch { await drop(userId); return null; }
        const t = now();
        const good = !!d && typeof d === 'object' && !Array.isArray(d) && d.v === 1 && typeof d.savedAt === 'number' && Number.isFinite(d.savedAt) && Number.isInteger(d.step) && (d.step as number) >= 1 && (d.step as number) <= 3 && !!d.values && typeof d.values === 'object' && !Array.isArray(d.values) && d.savedAt <= t;
        if (!good || t - (d.savedAt as number) >= DRAFT_TTL_MS) { await drop(userId); return null; }
        return { step: d.step as number, values: d.values as DraftValues, savedAt: d.savedAt as number };
      } catch { return null; }
    },
    /** Completion, or sign-out when the user id is known. */
    async clear(userId: string): Promise<void> {
      if (!okId(userId)) return; await drop(userId);
      try { const idx = await readIndex(); if (idx.includes(userId)) await storage.setItem(INDEX_KEY, JSON.stringify(idx.filter(x => x !== userId))); } catch { /* ignore */ }
    },
    /** Sign-out: every draft this device knows about (the session may already be gone, so no user id is needed). */
    async clearAll(): Promise<void> {
      for (const id of await readIndex()) await drop(id);
      try { await storage.removeItem(INDEX_KEY); } catch { /* ignore */ }
    },
  };
}
