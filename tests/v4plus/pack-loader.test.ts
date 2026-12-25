// BUILD-PLAN W5.1 lazy pack loading (requirements 12.02, 16.02; ARCHITECTURE 17.1, 17.7): a registry maps each pack code to a
// dynamic import(); only `general` (and the small keyword manifests) are in the first bundle; a pack is fetched on first use,
// validated by the guards at load and kept for the session. Unknown codes, failed loads and packs that fail a guard fall back
// to `general`. Strictest rule wins: if the manifest or the pack says physical, the pack is treated as physical.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createPackCache, loadPack } from '../../src/curriculum/loader';
import { ALL_PACK_CODES, LATER_PACK_CODES, PACK_MANIFESTS, type AnyPack, type AnyPackCode } from '../../src/curriculum/registry';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
import { general } from '../../src/curriculum/packs/general';
import { gymnastics } from '../../src/curriculum/packs/gymnastics';

const root = join(__dirname, '..', '..');
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const stub = (pack: AnyPack) => vi.fn(async () => pack);
const loadersWith = (code: AnyPackCode, loader: () => Promise<AnyPack>) => ({ ...PACK_LOADERS, [code]: loader });

describe('pack registry (W5.1, 16.02)', () => {
  it('lists the four W0 packs and the nine later packs, one loader and one manifest each', () => {
    expect([...LATER_PACK_CODES].sort()).toEqual(['chess', 'dance', 'football', 'handwriting', 'martial_arts', 'maths', 'music', 'skating', 'storytelling', 'tuition', 'yoga']);
    expect(ALL_PACK_CODES).toEqual(expect.arrayContaining(['drawing', 'phonetics', 'gymnastics', 'general', ...LATER_PACK_CODES])); // V6 courses join as their lanes register them
    for (const code of ALL_PACK_CODES) { expect(typeof PACK_LOADERS[code]).toBe('function'); expect(PACK_MANIFESTS[code].code).toBe(code); }
  });
  it('only general, the manifests and the safety rules are imported statically; every other pack is a dynamic import()', () => {
    const files = ['src/curriculum/registry.ts', 'src/curriculum/loader.ts', 'src/curriculum/packs/manifests.ts'].map(f => readFileSync(join(root, f), 'utf8'));
    const statics = files.flatMap(t => [...t.matchAll(/^import\s+(?!type\b)[^;]*from\s+'([^']+)'/gm)].map(m => m[1]));
    expect(statics.filter(p => p.includes('/packs/') || p.startsWith('./packs')).filter(p => !/packs\/(general|manifests|safety)$/.test(p))).toEqual([]);
    const lanes = ['artsLanguage', 'sport'].map(f => readFileSync(join(root, `src/curriculum/packs/lanes/${f}.ts`), 'utf8'));
    for (const t of lanes) expect([...t.matchAll(/^import\s+(?!type\b)[^;]*from\s+'([^']+)'/gm)].map(m => m[1])).toEqual(['../build']);
    for (const code of ALL_PACK_CODES.filter(c => c !== 'general' && !PACK_MANIFESTS[c].held)) expect(files[0].includes(`import('./packs/${code}')`) || lanes.some(t => t.includes(`import('../${code}')`)), code).toBe(true);
  });
  it('manifest keywords, label and physical flag match the pack they describe', async () => {
    for (const code of ALL_PACK_CODES) {
      const pack = await PACK_LOADERS[code]!();
      const m = PACK_MANIFESTS[code];
      expect({ code: pack.code, label: pack.label, physical: pack.physical, keywords: pack.keywords, specialisations: pack.specialisations })
        .toEqual({ code: m.code, label: m.label, physical: m.physical, keywords: m.keywords, specialisations: m.specialisations });
    }
  });
});

describe('loadPack (W5.1)', () => {
  it('unknown code → general, without calling any loader', async () => {
    const cache = createPackCache();
    expect((await cache.load('underwater basket weaving')).code).toBe('general');
    expect((await cache.loadResult('')).fellBack).toBe('unknown');
    expect((await loadPack('nope')).code).toBe('general');
  });
  it('a loaded pack passes the guards and is returned', async () => {
    const r = await createPackCache().loadResult('football');
    expect(r.fellBack).toBeNull(); expect(r.pack.code).toBe('football');
  });
  it('a pack is fetched once and kept for the session, even for concurrent first calls', async () => {
    const loader = stub(clone(gymnastics));
    const cache = createPackCache(loadersWith('gymnastics', loader));
    const [a, b] = await Promise.all([cache.load('gymnastics'), cache.load('gymnastics')]);
    await cache.load('gymnastics');
    expect(loader).toHaveBeenCalledTimes(1); expect(a).toBe(b);
    expect(cache.peek('gymnastics')?.code).toBe('gymnastics');
  });
  it('a failed load falls back to general and is retried on the next call (not cached as general)', async () => {
    const loader = vi.fn().mockRejectedValueOnce(new Error('chunk failed')).mockResolvedValueOnce(clone(gymnastics));
    const cache = createPackCache(loadersWith('gymnastics', loader));
    const first = await cache.loadResult('gymnastics');
    expect(first.pack.code).toBe('general'); expect(first.fellBack).toBe('load-failed');
    expect(cache.peek('gymnastics')).toBeUndefined();
    expect((await cache.load('gymnastics')).code).toBe('gymnastics'); expect(loader).toHaveBeenCalledTimes(2);
  });
  it('a pack that fails a guard falls back to general (validated at load)', async () => {
    const bad = clone(gymnastics); bad.activities[0].objective = 'Guaranteed results';
    const r = await createPackCache(loadersWith('gymnastics', stub(bad))).loadResult('gymnastics');
    expect(r.pack).toBe(general); expect(r.fellBack).toBe('guard-failed'); expect(r.errors.join(' ')).toMatch(/activities\[0\]\.objective/);
  });
  it('a loader that returns another pack’s code falls back to general', async () => {
    const r = await createPackCache(loadersWith('football', stub(clone(general) as AnyPack))).loadResult('football');
    expect(r.pack.code).toBe('general'); expect(r.fellBack).toBe('code-mismatch');
  });
  it('strictest rule wins: a physical-manifest pack that says physical:false is still treated as physical and gated', async () => {
    const softened = clone(gymnastics); softened.physical = false; softened.activities[0].supervised = false;
    const r = await createPackCache(loadersWith('gymnastics', stub(softened))).loadResult('gymnastics');
    expect(r.fellBack).toBe('guard-failed'); expect(r.errors.join(' ')).toMatch(/activities\[0\].*supervised/);
    const fine = clone(gymnastics); fine.physical = false;
    const ok = await createPackCache(loadersWith('gymnastics', stub(fine))).loadResult('gymnastics');
    expect(ok.fellBack).toBeNull(); expect(ok.pack.physical).toBe(true);
  });
  it('general itself never needs a fetch', async () => {
    const cache = createPackCache();
    expect(cache.peek('general')).toBe(general);
    expect(await cache.load('general')).toBe(general);
  });
});
