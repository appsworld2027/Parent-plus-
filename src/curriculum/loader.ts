// Lazy pack loader (BUILD-PLAN W5.1; requirement 16.02 "validated at load"). A pack is fetched once per session and kept
// (frozen, so no caller can change it for everyone else); concurrent first calls share one fetch. Fail closed to `general`: an
// unknown or non-string code, a failed or timed-out fetch (retried next call), a pack whose code differs from the one asked for,
// a malformed or too-small pack, or a pack that fails a guard. Strictest rule wins: when the manifest or the pack says physical,
// the pack is treated as physical, so the supervision, age-band and equipment gate always applies, and its content must meet
// every matching prototype safety rule (packs/safety.ts; highest minimum age, all required equipment).
import { courseErrors } from './check';
import { general } from './packs/general';
import { PACK_LOADERS, PACK_MANIFESTS, type AnyPack, type AnyPackCode, type PackLoaders } from './registry';

export { packStructureErrors } from './check';

export type FallBack = 'unknown' | 'load-failed' | 'code-mismatch' | 'guard-failed';
export type LoadResult = { pack: AnyPack; fellBack: FallBack | null; errors: string[] };
export type PackCacheOptions = { timeoutMs?: number };

function deepFreeze<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v as object)) deepFreeze(x); }
  return v;
}

export function createPackCache(loaders: PackLoaders = PACK_LOADERS, options: PackCacheOptions = {}) {
  const timeoutMs = options.timeoutMs ?? 15_000;
  const ready = new Map<AnyPackCode, AnyPack>([['general', general]]);
  const pending = new Map<AnyPackCode, Promise<LoadResult>>();
  const fallback = (fellBack: FallBack, errors: string[] = []): LoadResult => ({ pack: general, fellBack, errors });
  const isCode = (code: string): code is AnyPackCode => Object.prototype.hasOwnProperty.call(loaders, code) && Object.prototype.hasOwnProperty.call(PACK_MANIFESTS, code);

  async function fetchPack(code: AnyPackCode): Promise<LoadResult> {
    let loaded: AnyPack;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      loaded = await Promise.race([
        loaders[code]!(),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs); }),
      ]);
    } catch (e) { return fallback('load-failed', [String((e as Error)?.message ?? e)]); } finally { if (timer) clearTimeout(timer); }
    if (!loaded || typeof loaded !== 'object' || loaded.code !== code) return fallback('code-mismatch', [`asked for ${code}, got ${(loaded as AnyPack | undefined)?.code}`]);
    try {
      const physical = loaded.physical === true || PACK_MANIFESTS[code].physical;
      const pack = physical === loaded.physical ? loaded : { ...loaded, physical };
      const errors = courseErrors(pack);
      if (errors.length) return fallback('guard-failed', errors);
      const kept = deepFreeze(pack);
      ready.set(code, kept);
      return { pack: kept, fellBack: null, errors: [] };
    } catch (e) { return fallback('guard-failed', [`malformed pack: ${String((e as Error)?.message ?? e)}`]); }
  }

  function loadResult(code: unknown): Promise<LoadResult> {
    const key = typeof code === 'string' ? code.trim().toLowerCase() : '';
    if (!key || !isCode(key)) return Promise.resolve(fallback('unknown'));
    const have = ready.get(key);
    if (have) return Promise.resolve({ pack: have, fellBack: null, errors: [] });
    let p = pending.get(key);
    if (!p) { p = fetchPack(key).finally(() => pending.delete(key)); pending.set(key, p); }
    return p;
  }

  return {
    loadResult,
    load: async (code: unknown) => (await loadResult(code)).pack,
    peek: (code: unknown): AnyPack | undefined => (typeof code === 'string' ? ready.get(code.trim().toLowerCase() as AnyPackCode) : undefined),
  };
}

const session = createPackCache();
export const loadPack = session.load;
export const loadPackResult = session.loadResult;
export const peekPack = session.peek;
