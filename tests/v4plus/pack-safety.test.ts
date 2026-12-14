// Physical safety for expertise packs (P12, D-V4P-06; 16.02 validated at load; 16.12 safety controls). Ported from the V4+
// prototype rules table (docs/product/coach-v4plus/prototype/src/data.js SAFETY; prototype README review 5 M2 and review 3 C):
// strictest rule wins: every matching rule is evaluated, the highest minimum age and the union of required equipment apply,
// and a blocked activity gets a safe alternative with a one-line "Supervise" reason. Packs are checked across ALL codes.
import { describe, expect, it } from 'vitest';
import { createPackCache } from '../../src/curriculum/loader';
import { ALL_PACK_CODES, PACK_LOADERS, type AnyPack } from '../../src/curriculum/registry';
import { gateActivity, packSafetyErrors, SAFETY_RULES } from '../../src/curriculum/packs/safety';
import { gymnastics } from '../../src/curriculum/packs/gymnastics';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const all = async () => Promise.all(ALL_PACK_CODES.map(async c => [c, await PACK_LOADERS[c]()] as const));

describe('materials stay within declared equipment (P125 finding from L2)', () => {
  it('in every physical pack, each session template lists only materials that are in its own equipment', async () => {
    const leaks: string[] = [];
    for (const [code, p] of await all()) if (p.physical) for (const t of p.sessionTemplates) {
      const have = new Set(t.equipment.map(e => e.toLowerCase()));
      for (const m of t.materials) if (!have.has(m.toLowerCase())) leaks.push(`${code}/${t.id}: ${m}`);
    }
    expect(leaks).toEqual([]);
  });
  it('the gymnastics jump plan no longer shows cones to a coach who has only mats', () => {
    for (const t of gymnastics.sessionTemplates) for (const m of t.materials) expect(t.equipment).toContain(m);
  });
  it('a pack whose materials leak outside its equipment fails safety and the loader falls back to general', async () => {
    const bad = clone(gymnastics) as AnyPack; bad.sessionTemplates[0].materials = [...bad.sessionTemplates[0].materials, 'trampoline'];
    expect(packSafetyErrors(bad).join(' ')).toMatch(/sessionTemplates\[0\].*trampoline.*equipment/);
    const r = await createPackCache({ ...PACK_LOADERS, gymnastics: async () => bad }).loadResult('gymnastics');
    expect(r.fellBack).toBe('guard-failed');
  });
});

describe('strictest rule wins (prototype SAFETY table)', () => {
  it('rules exist for gymnastics, football, dance and yoga, at pack and specialisation level', () => {
    for (const k of ['pack:gymnastics', 'pack:football', 'pack:dance', 'pack:yoga', 'trampoline', 'goalkeeping', 'kathak', 'kids yoga']) expect(SAFETY_RULES[k]?.length).toBeGreaterThan(0);
  });
  it('all matching rules apply: highest minimum age and the union of required equipment', () => {
    const g = gateActivity('gymnastics', 'Roll along the beam, then a handstand', { specialisation: 'artistic gymnastics' });
    expect(g.minAge).toBe(8); // handstand 8 beats roll 5 and beam 6
    expect(g.requires.sort()).toEqual(['low beam', 'mats', 'spotter (second adult)']);
  });
  it('before age and equipment are known a gated activity is blocked with a safe alternative and a Supervise reason', () => {
    const g = gateActivity('football', 'Heading practice in pairs', {});
    expect(g.allowed).toBe(false); expect(g.alternative).toBe('Passing in pairs');
    expect(g.reason).toMatch(/^Supervise: /);
  });
  it('passes only when the youngest child is old enough and every required item is there', () => {
    const text = 'Goalkeeper diving onto mats';
    expect(gateActivity('football', text, { specialisation: 'goalkeeping', youngestAge: 9, equipment: ['mats', 'goalkeeper gloves'] }).allowed).toBe(true);
    expect(gateActivity('football', text, { specialisation: 'goalkeeping', youngestAge: 7, equipment: ['mats', 'goalkeeper gloves'] }).allowed).toBe(false);
    expect(gateActivity('football', text, { specialisation: 'goalkeeping', youngestAge: 9, equipment: ['mats'] }).allowed).toBe(false);
  });
  it('word boundaries: "Controlled" is not a roll, ungated text needs nothing', () => {
    const g = gateActivity('gymnastics', 'Controlled stops on two feet', {});
    expect(g).toMatchObject({ allowed: true, minAge: 0, requires: [], rules: [] });
  });
  it('non-physical packs are never gated', () => {
    expect(gateActivity('drawing', 'Draw a cartwheel', {}).allowed).toBe(true);
  });
});

describe('every physical pack’s own content already meets its strictest rules (checked at load)', () => {
  it('each activity and template that names a gated skill is age-banded and equipped for it, in every pack', async () => {
    const errors = (await all()).flatMap(([, p]) => packSafetyErrors(p));
    expect(errors).toEqual([]);
  });
  it('a roll offered to 3–5 year olds is rejected (rolls need age 5)', () => {
    const bad = clone(gymnastics) as AnyPack;
    const roll = bad.activities.find(a => /roll/i.test(a.title))!; roll.ageBands = ['3-5', '6-8'];
    expect(packSafetyErrors(bad).join(' ')).toMatch(/Rolls and landings.*age 5/);
  });
});
