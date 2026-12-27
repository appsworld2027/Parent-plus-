// Lazy pack loader (BUILD-PLAN W5.1; requirement 16.02 "validated at load"). A pack is fetched once per session and kept
// (frozen, so no caller can change it for everyone else); concurrent first calls share one fetch. Fail closed to `general`: an
// unknown or non-string code, a failed or timed-out fetch (retried next call), a pack whose code differs from the one asked for,
// a malformed or too-small pack, or a pack that fails a guard. Strictest rule wins: when the manifest or the pack says physical,
// the pack is treated as physical, so the supervision, age-band and equipment gate always applies, and its content must meet
// every matching prototype safety rule (packs/safety.ts; highest minimum age, all required equipment).
// V6: once connected to the course library (coursesService.ts), a newer published copy from the database replaces the shipped pack after passing the very same checks. Without a connection, on any
// failure, or when that copy is not fit, the coach keeps the shipped one.
import type { Published } from './published';
import type { CoachTypeEntry } from './types';
import { general } from './packs/general';
import { PACK_LOADERS, PACK_MANIFESTS, type AnyPack, type AnyPackCode, type PackLoaders } from './registry';

export type FallBack = 'unknown' | 'load-failed' | 'code-mismatch' | 'guard-failed' | 'held';
export type LoadResult = { pack: AnyPack; fellBack: FallBack | null; errors: string[] };
export type PackCacheOptions = { /** The checks (fit.ts). When they cannot be fetched, no course is shown that they have not seen. */ fit?: typeof getFit; timeoutMs?: number; published?: Published; /** Why a course may not be shown yet; from its manifest. */ held?: (code: AnyPackCode) => string | undefined };

const getFit = () => import('./fit');

export function createPackCache(loaders: PackLoaders = PACK_LOADERS, options: PackCacheOptions = {}) {
  const timeoutMs = options.timeoutMs ?? 15_000;
  const held = options.held ?? ((code: AnyPackCode) => PACK_MANIFESTS[code].held);
  const fit = options.fit ?? getFit;
  let published = options.published;
  const ready = new Map<AnyPackCode, AnyPack>([['general', general]]);
  const opened = new Set<AnyPackCode>(); // asked the course library already (or there is none to ask)
  const pending = new Map<AnyPackCode, Promise<LoadResult>>();
  const fallback = (fellBack: FallBack, errors: string[] = []): LoadResult => ({ pack: ready.get('general') ?? general, fellBack, errors });
  const isCode = (code: string): code is AnyPackCode => Object.prototype.hasOwnProperty.call(PACK_MANIFESTS, code);

  async function inTime<T>(work: Promise<T>): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { return await Promise.race([work, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs); })]); } finally { if (timer) clearTimeout(timer); }
  }
  async function open(code: AnyPackCode): Promise<LoadResult> {
    const from = published, own = ready.get(code);
    const shipped: LoadResult = own ? { pack: own, fellBack: null, errors: [] } : held(code) ? fallback('held', [held(code)!]) : Object.prototype.hasOwnProperty.call(loaders, code) ? await fetchPack(code) : fallback('unknown');
    if (!from) { if (!shipped.fellBack) opened.add(code); return shipped; }
    let checks: Awaited<ReturnType<typeof fit>>; try { checks = await inTime(fit()); } catch { return shipped; } // no newer copy unread; asked again at the next look
    const best = await from.newest(`course:${code}`, shipped.fellBack ? null : shipped.pack, c => checks.parseCourse(code, c));
    if (!best) return shipped;
    ready.set(code, best); if (from === published) opened.add(code);
    return { pack: best, fellBack: null, errors: [] };
  }
  async function fetchPack(code: AnyPackCode): Promise<LoadResult> {
    let loaded: AnyPack, checks: Awaited<ReturnType<typeof fit>>;
    try { [loaded, checks] = await inTime(Promise.all([loaders[code]!(), fit()])); } catch (e) { return fallback('load-failed', [String((e as Error)?.message ?? e)]); }
    if (!loaded || typeof loaded !== 'object' || loaded.code !== code) return fallback('code-mismatch', [`asked for ${code}, got ${(loaded as AnyPack | undefined)?.code}`]);
    try {
      const pack = checks.strict(loaded);
      const errors = checks.courseErrors(pack, true); // our own file, asked everything before it was shipped
      if (errors.length) return fallback('guard-failed', errors);
      const kept = checks.deepFreeze(pack);
      ready.set(code, kept);
      return { pack: kept, fellBack: null, errors: [] };
    } catch (e) { return fallback('guard-failed', [`malformed pack: ${String((e as Error)?.message ?? e)}`]); }
  }

  function loadResult(code: unknown): Promise<LoadResult> {
    const key = typeof code === 'string' ? code.trim().toLowerCase() : '';
    if (!key || !isCode(key)) return Promise.resolve(fallback('unknown'));
    const have = ready.get(key);
    if (have && (opened.has(key) || !published)) return Promise.resolve({ pack: have, fellBack: null, errors: [] });
    let p = pending.get(key);
    if (!p) { p = open(key).finally(() => pending.delete(key)); pending.set(key, p); }
    return p;
  }

  return {
    /** From now on every course is checked against the library once. */
    connect(next: Published) { published = next; opened.clear(); },
    /** The newest fit copy of a coach type's content: the shipped one unless the library has a newer. */
    coachType: async (shipped: CoachTypeEntry): Promise<CoachTypeEntry> => {
      if (!published) return shipped; let checks: Awaited<ReturnType<typeof fit>>; try { checks = await inTime(fit()); } catch { return shipped; }
      const parse = (c: unknown) => { const e = c as CoachTypeEntry; return e?.coachType === shipped.coachType && !checks.coachTypeErrors(e).length ? checks.deepFreeze(e) : null; };
      return (await published?.newest(`coach:${shipped.coachType}`, shipped, parse)) ?? shipped;
    },
    loadResult,
    load: async (code: unknown) => (await loadResult(code)).pack,
    peek: (code: unknown): AnyPack | undefined => (typeof code === 'string' ? ready.get(code.trim().toLowerCase() as AnyPackCode) : undefined),
  };
}

const session = createPackCache();
export const loadPack = session.load;
export const loadPackResult = session.loadResult;
export const peekPack = session.peek;
export const connectPublished = session.connect;
export const loadCoachType = session.coachType;
