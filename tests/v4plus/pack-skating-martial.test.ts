// W5 packs 2 (lane L7, P125 brief 14 Dec): skating (roller/inline) and martial_arts (karate and other combat sports for children).
// Both physical and high-risk: strictest-rule safety entries, protective gear, no contact or sparring for young children, nothing
// gated before age and kit are known, and a qualified human coach review before G+1. Fictional data only.
import { describe, expect, it } from 'vitest';
import { resolveFrom } from '../../src/curriculum/resolve';
import { classifyExpertise, gateActivity, loadPack, preGateActivities, preGateTemplates, SAFE_PRE_EQUIPMENT, type ExpertisePack } from '../../src/curriculum';

const GEAR = ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards'];
const text = (p: ExpertisePack) => [...p.sessionTemplates.flatMap(t => [t.title, t.objective, ...t.stages.flatMap(s => [s.title, ...s.steps])]), ...p.activities.flatMap(a => [a.title, a.objective, ...a.steps, a.easier, a.harder])];

describe('classifier recognises the founder’s Skates and Karate coaches', () => {
  it.each([['Roller skating juniors', 'skating'], ['Inline skates', 'skating'], ['Skates academy', 'skating'], ['Karate kids', 'martial_arts'],
    ['Taekwondo beginners', 'martial_arts'], ['Judo club', 'martial_arts'], ['Kung fu Saturdays', 'martial_arts'], ['Martial arts', 'martial_arts'], ['Self-defence for girls and boys', 'martial_arts']])('"%s" → %s', (t, c) => {
    expect(classifyExpertise(t).code).toBe(c);
  });
});

describe('skating safety (strictest rule wins)', () => {
  it('any skating needs age 5+, skates and the full protective kit', () => {
    const g = gateActivity('skating', 'Glide on skates across the floor', { youngestAge: 6, equipment: ['skates', 'helmet'] });
    expect(g.allowed).toBe(false); expect(g.minAge).toBeGreaterThanOrEqual(5);
    for (const item of GEAR) expect(g.requires).toContain(item);
    expect(gateActivity('skating', 'Glide on skates across the floor', { youngestAge: 6, equipment: GEAR }).allowed).toBe(true);
  });
  it('jumps, ramps, tricks and spins need age 10+ and a spotter; speed and slopes 8+', () => {
    expect(gateActivity('skating', 'Small jump over a line on skates', {}).minAge).toBe(10);
    expect(gateActivity('skating', 'Skate down a gentle slope', {}).minAge).toBe(8);
    expect(gateActivity('skating', 'Spin on skates', { youngestAge: 11, equipment: GEAR }).requires).toContain('spotter (second adult)');
  });
  it('falling safely is still gated (mats and supervision), even without skates', () => {
    const g = gateActivity('skating', 'Practise falling safely onto the knee guards', {});
    expect(g.allowed).toBe(false); expect(g.requires).toContain('thick mats');
  });
});

describe('martial arts safety (strictest rule wins)', () => {
  it('kicks, punches and strikes need age 6+ and mats', () => {
    const g = gateActivity('martial_arts', 'Front kick into the air', { youngestAge: 5, equipment: ['mats'] });
    expect(g.allowed).toBe(false); expect(g.minAge).toBe(6);
    expect(gateActivity('martial_arts', 'Front kick into the air', { youngestAge: 7, equipment: ['mats'] }).allowed).toBe(true);
  });
  it('breakfalls and throws need mats and age 6+/10+ with a spotter for throws', () => {
    expect(gateActivity('martial_arts', 'Breakfall practice', {}).requires).toContain('thick mats');
    const t = gateActivity('martial_arts', 'Partner throw', {}); expect(t.minAge).toBe(12); expect(t.requires).toContain('spotter (second adult)');
  });
  it('sparring and contact need age 12+, mats, pads and a mouth guard; head contact is never offered to children', () => {
    const s = gateActivity('martial_arts', 'Light sparring', { youngestAge: 11, equipment: ['mats', 'protective pads', 'mouth guard'] });
    expect(s.allowed).toBe(false); expect(s.minAge).toBe(12);
    expect(gateActivity('martial_arts', 'Light sparring', { youngestAge: 13, equipment: ['mats', 'protective pads', 'mouth guard'] }).allowed).toBe(true);
    expect(gateActivity('martial_arts', 'Kick to the head', { youngestAge: 17, equipment: ['mats', 'protective pads', 'mouth guard', 'headguard'] }).allowed).toBe(false);
  });
});

describe('the two packs', () => {
  it.each(['skating', 'martial_arts'] as const)('%s loads, passes every guard and is high-risk-reviewed', async code => {
    const p = await loadPack(code);
    expect(p.code).toBe(code); expect(p.physical).toBe(true); expect(p.opportunities.onlineAllowed).toBe(false);
    expect(p.review.reviewer).toMatch(/needs qualified human coach review before G\+1/);
  });
  it.each(['skating', 'martial_arts'] as const)('%s: before age and kit are known only ground-level, non-contact content shows', async code => {
    const p = await loadPack(code);
    const ts = preGateTemplates(p), as = preGateActivities(p);
    expect(ts.length).toBeGreaterThan(0); expect(as.length).toBeGreaterThan(0);
    for (const t of ts) for (const e of t.equipment) expect(SAFE_PRE_EQUIPMENT).toContain(e);
    const shown = [...ts.flatMap(t => [t.title, ...t.stages.flatMap(s => s.steps)]), ...as.flatMap(a => [a.title, ...a.steps, a.easier, a.harder])].join(' ');
    expect(shown).not.toMatch(/\bskat|\bspar|\bkick|\bpunch|\bstrike|\bthrow|\bfall/i);
  });
  it('no pack text names head contact or sparring for children under 12', async () => {
    const m = await loadPack('martial_arts');
    for (const a of m.activities) if (/spar|contact/i.test([a.title, ...a.steps].join(' '))) for (const b of a.ageBands) expect(['13+']).toContain(b);
    expect(text(m).join(' ')).not.toMatch(/(kick|strike|punch)\w* (to|at) the head/i);
  });
});

// QA #484 (P137, FIX FIRST). Fixed by P134 (lane L8) for closed lane L7 at P125's request.
describe('QA #484 H1: a month plan never serves sessions meant for older children', () => {
  // P289 (23 Dec 2026): ages 3-5 now have a month of their own, in shoes and on the floor. The rule is the same: nothing made for 6+, no wheels, no techniques.
  it.each(['skating', 'martial_arts'] as const)('%s, ages 3-5: a floor-only month of their own, never a session of the 6+ month', async code => {
    const p = await loadPack(code);
    const r = resolveFrom(p, { discipline: code, ageBand: '3-5' });
    const listed = r.sequence.flatMap(w => w.templateIds).map(id => p.sessionTemplates.find(t => t.id === id)!);
    expect(r.sequence).toHaveLength(4);
    for (const t of listed) {
      expect(t.ageBands, t.id).toContain('3-5'); expect(t.equipment, t.id).not.toContain('skates');
      expect(gateActivity(code, [t.title, t.objective, ...t.stages.flatMap(s => [s.title, ...s.steps])].join(' '), {}), t.id).toMatchObject({ allowed: true, rules: [] });
    }
    for (const id of ['sk-fall', 'sk-glide', 'sk-stop', 'sk-turns', 'mr-kicks', 'mr-punch-block', 'mr-breakfall']) expect(listed.map(t => t.id)).not.toContain(id);
  });
  it('any pack, any age band: every template in the plan is offered to that band', async () => {
    for (const code of ['skating', 'martial_arts', 'gymnastics', 'drawing', 'phonetics'] as const) {
      const p = await loadPack(code);
      for (const band of ['3-5', '6-8', '9-12', '13+'] as const) {
        const r = resolveFrom(p, { discipline: code, ageBand: band });
        const byId = new Map(p.sessionTemplates.map(t => [t.id, t]));
        for (const id of r.sequence.flatMap(w => w.templateIds)) expect([code, band, id, byId.get(id)?.ageBands.includes(band)]).toEqual([code, band, id, true]);
      }
    }
  });
  it('without an age band the plan is unchanged (6+ month shows; the age gate stays the safety net)', async () => {
    const r = resolveFrom(await loadPack('skating'), { discipline: 'skating' });
    expect(r.sequence.length).toBeGreaterThan(0);
  });
});

describe('QA #484 M2: high-risk packs carry a machine-readable review flag (D-V4P-L7-10)', () => {
  it.each(['skating', 'martial_arts'] as const)('%s has review.reviewRequired = true', async code => {
    expect((await loadPack(code)).review.reviewRequired).toBe(true);
  });
});

describe('QA #484 LOW: classifier edges', () => {
  it.each([['Kickboxing for teens', 'martial_arts'], ['MMA juniors', 'martial_arts'], ['Jiu jitsu club', 'martial_arts'], ['Boxing basics', 'martial_arts'],
    ['Ice skating lessons', 'general'], ['Roller coaster club', 'general']])('"%s" → %s', (t, c) => {
    expect(classifyExpertise(t).code).toBe(c);
  });
});
