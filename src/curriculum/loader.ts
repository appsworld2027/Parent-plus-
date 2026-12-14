// Lazy pack loader (BUILD-PLAN W5.1; requirement 16.02 "validated at load"). A pack is fetched once per session and kept
// (frozen, so no caller can change it for everyone else); concurrent first calls share one fetch. Fail closed to `general`: an
// unknown or non-string code, a failed or timed-out fetch (retried next call), a pack whose code differs from the one asked for,
// a malformed or too-small pack, or a pack that fails a guard. Strictest rule wins: when the manifest or the pack says physical,
// the pack is treated as physical, so the supervision, age-band and equipment gate always applies, and its content must meet
// every matching prototype safety rule (packs/safety.ts; highest minimum age, all required equipment).
import { packGuardErrors } from './guards';
import { general } from './packs/general';
import { packSafetyErrors } from './packs/safety';
import { PACK_LOADERS, PACK_MANIFESTS, type AnyPack, type AnyPackCode, type PackLoader } from './registry';

export type FallBack = 'unknown' | 'load-failed' | 'code-mismatch' | 'guard-failed';
export type LoadResult = { pack: AnyPack; fellBack: FallBack | null; errors: string[] };
export type PackCacheOptions = { timeoutMs?: number };

const LAUNCH = new Set(['drawing', 'phonetics', 'gymnastics']);
const isArr = (v: unknown): v is unknown[] => Array.isArray(v);

// Structure and minimum content (04-EXPERTISE-PACKS sections 2 and 3, item 6; QA P137 M4). Never throws on any input.
export function packStructureErrors(pack: AnyPack): string[] {
  const p = pack as unknown as Record<string, unknown>;
  if (!p || typeof p !== 'object') return ['pack is not an object'];
  const errors: string[] = [];
  for (const k of ['sessionTemplates', 'activities', 'roadmaps', 'observationDimensions', 'keywords']) if (!isArr(p[k])) errors.push(`${k} must be a list`);
  for (const k of ['copy', 'theme', 'faqDefaults', 'opportunities', 'welcomeKit', 'review', 'specialisations']) if (!p[k] || typeof p[k] !== 'object') errors.push(`${k} is missing`);
  if (!(typeof p.version === 'number' && p.version >= 1)) errors.push('version must be 1 or more');
  if (errors.length) return errors;
  if (pack.code === 'general') return errors;
  const min = LAUNCH.has(pack.code) ? { t: 6, a: 15 } : { t: 4, a: 8 };
  if (pack.sessionTemplates.length < min.t) errors.push(`needs at least ${min.t} session templates`);
  if (pack.activities.length < min.a) errors.push(`needs at least ${min.a} activities`);
  if (pack.roadmaps.length < 1) errors.push('needs at least 1 roadmap');
  if (pack.observationDimensions.length < 4 || pack.observationDimensions.length > 6) errors.push('needs 4 to 6 observation dimensions');
  // Every roadmap week offers at least one template to each of the roadmap's age bands (QA P137 M2).
  const byId = new Map(pack.sessionTemplates.map(t => [t.id, t]));
  pack.roadmaps.forEach((r, i) => (r.weeks ?? []).forEach((w, j) => {
    for (const band of r.ageBands ?? []) if (!(w.templateIds ?? []).some(id => byId.get(id)?.ageBands?.includes(band))) errors.push(`roadmaps[${i}] (${r.id}) week ${j + 1} has no template for age ${band}`);
  }));
  return errors;
}

function deepFreeze<T>(v: T): T {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v as object)) deepFreeze(x); }
  return v;
}

export function createPackCache(loaders: Record<AnyPackCode, PackLoader> = PACK_LOADERS, options: PackCacheOptions = {}) {
  const timeoutMs = options.timeoutMs ?? 15_000;
  const ready = new Map<AnyPackCode, AnyPack>([['general', general]]);
  const pending = new Map<AnyPackCode, Promise<LoadResult>>();
  const fallback = (fellBack: FallBack, errors: string[] = []): LoadResult => ({ pack: general, fellBack, errors });
  const isCode = (code: string): code is AnyPackCode => Object.prototype.hasOwnProperty.call(loaders, code);

  async function fetchPack(code: AnyPackCode): Promise<LoadResult> {
    let loaded: AnyPack;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      loaded = await Promise.race([
        loaders[code](),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs); }),
      ]);
    } catch (e) { return fallback('load-failed', [String((e as Error)?.message ?? e)]); } finally { if (timer) clearTimeout(timer); }
    if (!loaded || typeof loaded !== 'object' || loaded.code !== code) return fallback('code-mismatch', [`asked for ${code}, got ${(loaded as AnyPack | undefined)?.code}`]);
    try {
      const physical = loaded.physical === true || PACK_MANIFESTS[code].physical;
      const pack = physical === loaded.physical ? loaded : { ...loaded, physical };
      const structure = packStructureErrors(pack);
      const errors = structure.length ? structure : [...packGuardErrors(pack), ...packSafetyErrors(pack)];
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
