// QA P137 review of PR #458 (FIX FIRST): regression tests for each finding, written before the fixes.
import { describe, expect, it } from 'vitest';
import {
  createPackCache, gateActivity, preGateActivities, preGateTemplates, resolveCurriculum, loadPack,
  type ExpertisePack, type PackCode,
} from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
import { packStructureErrors } from '../../src/curriculum/loader';
import { football } from '../../src/curriculum/packs/football';
import { yoga } from '../../src/curriculum/packs/yoga';
import { gymnastics } from '../../src/curriculum/packs/gymnastics';
import { ALL_PACK_CODES } from '../../src/curriculum/registry';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const all = async () => Promise.all(ALL_PACK_CODES.map(async c => [c, await PACK_LOADERS[c]!()] as const));

describe('surviving mutations', () => {
  it('(a) the safe alternative comes from the STRICTEST matching rule, whatever the rule order', () => {
    expect(gateActivity('gymnastics', 'A roll, then a handstand', {}).alternative).toBe('Floor-level shape practice'); // handstand 8 > roll 5
    expect(gateActivity('gymnastics', 'A handstand, then a roll', {}).alternative).toBe('Floor-level shape practice');
    expect(gateActivity('football', 'Small games, then heading', {}).minAge).toBe(12);
  });
  it('(b) a gated activity passes only when BOTH age and kit are known and sufficient', () => {
    const text = 'Log roll on the mats';
    expect(gateActivity('gymnastics', text, {}).allowed).toBe(false);
    expect(gateActivity('gymnastics', text, { youngestAge: 9 }).allowed).toBe(false);
    expect(gateActivity('gymnastics', text, { equipment: ['mats'] }).allowed).toBe(false);
    expect(gateActivity('gymnastics', text, { youngestAge: 9, equipment: ['mats'] }).allowed).toBe(true);
    expect(gateActivity('gymnastics', 'Statue shapes', {}).allowed).toBe(true); // ungated text is fine pre-gate
  });
});

describe('M1 the gate fails closed on non-exact input', () => {
  it('subject and specialisation are trimmed and case-folded', () => {
    expect(gateActivity('Gymnastics', 'handstand', { youngestAge: 3, equipment: [] }).allowed).toBe(false);
    expect(gateActivity('  FOOTBALL ', 'heading drill', { youngestAge: 9, equipment: ['soft ball'] }).allowed).toBe(false);
    expect(gateActivity('yoga', 'body scan', { specialisation: ' Mindfulness ', youngestAge: 4, equipment: ['quiet space'] }).allowed).toBe(false);
  });
  it('an unknown subject is denied with a Supervise reason, never waved through', () => {
    const g = gateActivity('parkour', 'wall run', { youngestAge: 12, equipment: ['mats'] });
    expect(g.allowed).toBe(false); expect(g.reason).toMatch(/^Supervise: /);
    expect(gateActivity('', 'anything', {}).allowed).toBe(false);
  });
  it('known non-physical subjects stay open', () => {
    expect(gateActivity(' Drawing', 'Draw a cartwheel', {}).allowed).toBe(true);
  });
});

describe('M2 age-appropriate month plans', () => {
  it('resolveCurriculum keeps only templates offered to the requested age band', async () => {
    for (const [code, p] of await all()) {
      await loadPack(code);
      for (const band of ['3-5', '6-8', '9-12', '13+'] as const) {
        const r = resolveCurriculum({ discipline: code as PackCode, ageBand: band });
        const byId = new Map(p.sessionTemplates.map(t => [t.id, t]));
        const variantFits = p.roadmaps.some(rm => rm.id === r.variantId && rm.ageBands.includes(band));
        if (!variantFits) continue;
        for (const w of r.sequence) for (const id of w.templateIds) expect(byId.get(id)!.ageBands, `${code} ${band} ${id}`).toContain(band);
      }
    }
  });
  it('every roadmap week offers at least one template for each of the roadmap’s age bands (all packs)', async () => {
    const errors = (await all()).flatMap(([, p]) => packStructureErrors(p).filter(e => /roadmap/.test(e)));
    expect(errors).toEqual([]);
  });
  it('small-sided games are a gated rule (age 5+, ball and cones)', () => {
    expect(gateActivity('football', 'Small-sided games', {}).rules).toContain('Small games');
  });
});

describe('M3 wording-proof yoga rules', () => {
  it('one-leg balances (tree pose, standing on one foot) are 6+ whatever they are called', () => {
    for (const text of ['Tree and mountain', 'Tree in the wind', 'Stand on one leg', 'standing balance']) expect(gateActivity('yoga', text, {}).minAge, text).toBe(6);
  });
  it('sun salutations and sun flows are 8+ at pack level, not only under one specialisation', () => {
    for (const text of ['Gentle sun flow', 'Sun salutation', 'surya namaskar']) expect(gateActivity('yoga', text, {}).minAge, text).toBe(8);
  });
  it('the yoga pack offers none of them to younger children', () => {
    for (const t of yoga.sessionTemplates) if (/tree|sun flow|salutation/i.test(t.title)) expect(t.ageBands).not.toContain('3-5');
    for (const a of yoga.activities) if (/tree|sun flow|salutation/i.test(a.title)) expect(a.ageBands).not.toContain('3-5');
  });
});

describe('M4 an empty or malformed pack never reaches a coach', () => {
  it('a pack below the minimum content falls back to general', async () => {
    const r = await createPackCache({ ...PACK_LOADERS, football: async () => ({ ...football, activities: [] }) }).loadResult('football');
    expect(r.fellBack).toBe('guard-failed'); expect(r.pack.code).toBe('general');
  });
  it('a structurally broken pack falls back to general instead of throwing', async () => {
    const r = await createPackCache({ ...PACK_LOADERS, football: async () => ({ code: 'football' } as unknown as ExpertisePack) }).loadResult('football');
    expect(r.fellBack).toBe('guard-failed'); expect(r.pack.code).toBe('general');
  });
});

describe('LOW loader hardening', () => {
  it('a non-string code resolves to general (unknown), never throws', async () => {
    const cache = createPackCache();
    for (const bad of [undefined, null, 42, {}]) expect((await cache.loadResult(bad as never)).fellBack).toBe('unknown');
  });
  it('a fetch that never settles times out to general and is retried next time', async () => {
    let calls = 0;
    const cache = createPackCache({ ...PACK_LOADERS, chess: () => { calls++; return calls === 1 ? new Promise(() => {}) : PACK_LOADERS.chess!(); } }, { timeoutMs: 20 });
    const first = await cache.loadResult('chess');
    expect(first.fellBack).toBe('load-failed');
    expect((await cache.load('chess')).code).toBe('chess');
  });
  it('a loaded pack is frozen, so no caller can change it for everyone else', async () => {
    const p = await createPackCache().load('music');
    expect(Object.isFrozen(p)).toBe(true); expect(Object.isFrozen(p.activities[0])).toBe(true);
  });
});

describe('LOW pre-gate lists respect specialisation rules (fail closed)', () => {
  it('without a known specialisation every specialisation rule of the subject applies', () => {
    expect(preGateActivities(yoga).map(a => a.id)).not.toContain('yo-a-body-scan'); // mindfulness body scan is 6+
    for (const t of preGateTemplates(gymnastics)) expect(gateActivity('gymnastics', [t.title, ...t.stages.flatMap(s => s.steps)].join(' '), { specialisation: 'pre-school gymnastics' }).allowed, t.id).toBe(true);
  });
  it('every physical pack still has pre-gate content', async () => {
    for (const [code, p] of await all()) if (p.physical) {
      expect(preGateTemplates(p).length, code).toBeGreaterThan(0); expect(preGateActivities(p).length, code).toBeGreaterThan(0);
    }
  });
  it('specialisations from the prototype are reachable: contemporary and folk dance, hatha yoga, hip hop', () => {
    expect(gateActivity('dance', 'floor work', { specialisation: 'contemporary', youngestAge: 9, equipment: ['music player'] }).requires).toContain('studio with mirror');
    expect(gateActivity('dance', 'dandiya circle', { specialisation: 'folk', youngestAge: 7, equipment: ['dandiya sticks'] }).allowed).toBe(true);
    expect(gateActivity('yoga', 'standing poses', { specialisation: 'hatha', youngestAge: 7, equipment: ['mats'] }).allowed).toBe(false);
    expect(gateActivity('dance', 'head spin', { specialisation: 'hip hop', youngestAge: 12, equipment: ['music player'] }).allowed).toBe(false);
  });
});
