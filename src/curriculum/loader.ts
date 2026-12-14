// Lazy pack loader (BUILD-PLAN W5.1; requirement 16.02 "validated at load"). A pack is fetched once per session and kept;
// concurrent first calls share one fetch. Fail closed to `general`: an unknown code, a failed fetch (retried next call), a pack
// whose code differs from the one asked for, or a pack that fails a guard. Strictest rule wins: when the manifest or the pack
// says physical, the pack is treated as physical, so the supervision, age-band and equipment gate always applies, and its
// content must meet every matching prototype safety rule (packs/safety.ts; highest minimum age, all required equipment).
import { packGuardErrors } from './guards';
import { general } from './packs/general';
import { packSafetyErrors } from './packs/safety';
import { PACK_LOADERS, PACK_MANIFESTS, type AnyPack, type AnyPackCode, type PackLoader } from './registry';
import type { ExpertisePack } from './types';

export type FallBack = 'unknown' | 'load-failed' | 'code-mismatch' | 'guard-failed';
export type LoadResult = { pack: AnyPack; fellBack: FallBack | null; errors: string[] };

const isCode = (code: string, loaders: Record<string, PackLoader>): code is AnyPackCode => Object.prototype.hasOwnProperty.call(loaders, code);

export function createPackCache(loaders: Record<AnyPackCode, PackLoader> = PACK_LOADERS) {
  const ready = new Map<AnyPackCode, AnyPack>([['general', general]]);
  const pending = new Map<AnyPackCode, Promise<LoadResult>>();
  const fallback = (fellBack: FallBack, errors: string[] = []): LoadResult => ({ pack: general, fellBack, errors });

  async function fetchPack(code: AnyPackCode): Promise<LoadResult> {
    let loaded: AnyPack;
    try { loaded = await loaders[code](); } catch (e) { return fallback('load-failed', [String((e as Error)?.message ?? e)]); }
    if (!loaded || loaded.code !== code) return fallback('code-mismatch', [`asked for ${code}, got ${loaded?.code}`]);
    const physical = loaded.physical || PACK_MANIFESTS[code].physical;
    const pack = physical === loaded.physical ? loaded : { ...loaded, physical };
    // The guards read content only; the code union widens with the wiring step (types.ts), so the cast is structural.
    const errors = [...packGuardErrors(pack as unknown as ExpertisePack), ...packSafetyErrors(pack)];
    if (errors.length) return fallback('guard-failed', errors);
    ready.set(code, pack);
    return { pack, fellBack: null, errors: [] };
  }

  function loadResult(code: string): Promise<LoadResult> {
    const key = (code ?? '').trim().toLowerCase();
    if (!isCode(key, loaders)) return Promise.resolve(fallback('unknown'));
    const have = ready.get(key);
    if (have) return Promise.resolve({ pack: have, fellBack: null, errors: [] });
    let p = pending.get(key);
    if (!p) { p = fetchPack(key).finally(() => pending.delete(key)); pending.set(key, p); }
    return p;
  }

  return {
    loadResult,
    load: async (code: string) => (await loadResult(code)).pack,
    peek: (code: string): AnyPack | undefined => ready.get(code as AnyPackCode),
  };
}

const session = createPackCache();
export const loadPack = session.load;
export const loadPackResult = session.loadResult;
export const peekPack = session.peek;
