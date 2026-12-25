// BUILD-PLAN W5 (lane L7): the nine later expertise packs (12.02 ≥ 8 activities per later pack; 16.02 versioned typed data,
// validated at load, content review checklist per pack). 04-EXPERTISE-PACKS.md sections 3 to 6.
import { describe, expect, it } from 'vitest';
import { packGuardErrors, type ExpertisePack } from '../../src/curriculum';
import { LATER_PACK_CODES, PACK_MANIFESTS, type AnyPack, type LaterPackCode } from '../../src/curriculum/registry';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
import { createPackCache } from '../../src/curriculum/loader';

const PALETTE = ['peach', 'lavender', 'mint', 'gold', 'rose', 'sky'];
// 04-EXPERTISE-PACKS.md section 4: theme accent, Try This example, next-class plan, roadmap; physical flag.
const CONCEPT: Record<LaterPackCode, { accent: string; tryThis: string; plan: string; roadmap: string; physical: boolean }> = {
  football: { accent: 'mint', tryThis: 'Dribbling challenge', plan: 'Ball control', roadmap: 'Football fundamentals', physical: true },
  dance: { accent: 'rose', tryThis: 'Rhythm and freeze', plan: 'Movement and expression', roadmap: 'Rhythm to routine', physical: true },
  music: { accent: 'sky', tryThis: 'Rhythm echo', plan: 'Listening and rhythm', roadmap: 'Musical foundations', physical: false },
  chess: { accent: 'sky', tryThis: 'Find the best move', plan: 'Tactical patterns', roadmap: 'Thinking ahead', physical: false },
  maths: { accent: 'gold', tryThis: 'Number detective', plan: 'Visual number concepts', roadmap: 'Mathematical discovery', physical: false },
  storytelling: { accent: 'lavender', tryThis: 'Finish the story', plan: 'Character and expression', roadmap: 'Story adventures', physical: false },
  yoga: { accent: 'mint', tryThis: 'Mindful movement', plan: 'Breathing and awareness', roadmap: 'Mindful foundations', physical: true },
  handwriting: { accent: 'sky', tryThis: 'Pattern play', plan: 'Letter formation', roadmap: 'Writing development', physical: false },
  tuition: { accent: 'sky', tryThis: 'Concept challenge', plan: 'Subject revision', roadmap: 'Progressive learning', physical: false },
  // W5 packs 2 (founder's test coaches, 14 Dec): high-risk physical subjects.
  skating: { accent: 'sky', tryThis: 'Statue balance', plan: 'Balance and gliding', roadmap: 'Rolling foundations', physical: true },
  martial_arts: { accent: 'gold', tryThis: 'Ready stance challenge', plan: 'Stance and control', roadmap: 'Respect and technique', physical: true },
};
const packs: [LaterPackCode, AnyPack][] = [];
const load = async () => { if (!packs.length) for (const c of LATER_PACK_CODES) packs.push([c, await PACK_LOADERS[c]!()]); return packs; };
const asPack = (p: AnyPack) => p as unknown as ExpertisePack;
const strings = (v: unknown): string[] => typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => k === 'tags' ? [] : strings(x)) : [];

describe.each(LATER_PACK_CODES)('later pack %s (12.02, 16.02)', code => {
  const get = async () => (await load()).find(([c]) => c === code)![1];
  it('passes every guard and loads through the lazy loader without falling back', async () => {
    expect(packGuardErrors(asPack(await get()))).toEqual([]);
    expect((await createPackCache().loadResult(code)).fellBack).toBeNull();
  });
  it('meets the later-pack minimum: ≥ 4 templates, ≥ 8 activities, ≥ 1 four-week roadmap, 4–6 observation dimensions (12.02, 14.01)', async () => {
    const p = await get();
    expect(p.sessionTemplates.length).toBeGreaterThanOrEqual(4);
    expect(p.activities.length).toBeGreaterThanOrEqual(8);
    expect(p.roadmaps.length).toBeGreaterThanOrEqual(1);
    expect(p.observationDimensions.length).toBeGreaterThanOrEqual(4); expect(p.observationDimensions.length).toBeLessThanOrEqual(6);
  });
  it('is versioned typed data built from its manifest, with the concept theme, Try This, plan and roadmap', async () => {
    const p = await get(); const c = CONCEPT[code];
    expect(p.version).toBeGreaterThanOrEqual(1);
    expect(p.keywords).toBe(PACK_MANIFESTS[code].keywords);
    expect(PALETTE).toContain(p.theme.accent); expect(p.theme.accent).toBe(c.accent);
    expect(p.physical).toBe(c.physical);
    expect(p.activities.map(a => a.title)).toContain(c.tryThis);
    expect(p.sessionTemplates.map(t => t.title)).toContain(c.plan);
    expect(p.roadmaps.map(r => r.title)).toContain(c.roadmap);
  });
  it('review checklist (16.02): reviewer note and date recorded; physical packs safety checked, supervised, age-banded, equipped, never online', async () => {
    const p = await get();
    expect(p.review.reviewer).toMatch(/AI-drafted/); expect(p.review.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    if (p.physical) {
      expect(p.review.safetyChecked).toBe(true);
      for (const a of p.activities) { expect(a.supervised).toBe(true); expect(a.ageBands.length).toBeGreaterThan(0); expect(a.equipment.length).toBeGreaterThan(0); }
      for (const t of p.sessionTemplates) expect(t.equipment.length).toBeGreaterThan(0);
      expect(p.opportunities.onlineAllowed).toBe(false);
    }
  });
  it('authoring rule (04 section 5): ids are prefixed by the pack, no outcome promises, no known characters or brands', async () => {
    const p = await get();
    const ids = [...p.sessionTemplates.map(t => t.id), ...p.activities.map(a => a.id), ...p.roadmaps.map(r => r.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const prefix = ids[0].split('-')[0]; for (const id of ids) expect(id.startsWith(`${prefix}-`)).toBe(true);
    const { keywords: _k, specialisations: _s, ...shown } = p;
    for (const s of strings(shown)) {
      expect(s).not.toMatch(/\bwill (improve|become|master|learn|be able)\b/i);
      expect(s).not.toMatch(/\b(disney|pokemon|pokémon|mickey|barbie|marvel|harry potter|peppa|doraemon|chhota bheem|jolly phonics|kumon|fifa|messi|ronaldo)\b/i);
    }
  });
});

describe('later pack prefixes do not collide across packs', () => {
  it('every id across the nine packs is unique', async () => {
    const all = (await load()).flatMap(([, p]) => [...p.sessionTemplates.map(t => t.id), ...p.activities.map(a => a.id)]);
    expect(new Set(all).size).toBe(all.length);
  });
});
