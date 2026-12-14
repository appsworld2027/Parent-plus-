// V4P-W0-01..03 (docs/product/coach-v4plus/ACCEPTANCE.md): pack schema, minimum content and content guards.
import { describe, expect, it } from 'vitest';
import { getPack, LAUNCH_PACKS, packGuardErrors, PACKS, textGuardError, type ExpertisePack } from '../../src/curriculum';

const clone = (p: ExpertisePack): ExpertisePack => JSON.parse(JSON.stringify(p));

describe('launch packs pass every guard (V4P-W0-01)', () => {
  it.each(LAUNCH_PACKS)('%s has no guard errors', code => {
    expect(packGuardErrors(getPack(code))).toEqual([]);
  });
  it.each(LAUNCH_PACKS)('%s meets the launch minimum (6 templates, 15 activities, 1 roadmap, 4–6 observation dimensions: 12.02, 14.01)', code => {
    const p = getPack(code);
    expect(p.sessionTemplates.length).toBeGreaterThanOrEqual(6);
    expect(p.activities.length).toBeGreaterThanOrEqual(15);
    expect(p.roadmaps.length).toBeGreaterThanOrEqual(1);
    expect(p.observationDimensions.length).toBeGreaterThanOrEqual(4);
    expect(p.observationDimensions.length).toBeLessThanOrEqual(6);
  });
  it('the general pack exists, passes guards and is the fallback for unknown codes', () => {
    expect(packGuardErrors(getPack('general'))).toEqual([]);
    expect(getPack('unknown-subject' as never).code).toBe('general');
  });
  it('pack codes are unique and match their registry key', () => {
    for (const [code, pack] of Object.entries(PACKS)) expect(pack.code).toBe(code);
  });
  it('concept examples are present: One circle five creations, Sound detective, Balance explorer', () => {
    expect(getPack('drawing').activities.map(a => a.title)).toContain('One circle, five creations');
    expect(getPack('phonetics').activities.map(a => a.title)).toContain('Sound detective');
    expect(getPack('gymnastics').activities.map(a => a.title)).toContain('Balance explorer');
  });
});

describe('guards reject unsafe or untrue content (V4P-W0-02, V4P-W0-03)', () => {
  it.each([
    ['Classes in high demand this month', 'invented demand'],
    ['Our marketing kit', 'sales language'],
    ['A tool to generate leads', 'sales language'],
    ['Call 98765 43210 to join', 'contact'],
    ['Visit www.example.com', 'link'],
    ['Students love this class', 'fabrication'],
    ['Limited seats, hurry', 'urgency'],
    ['A certified coach', 'credential claim'],
    ['In-demand skill for kids', 'invented demand (hyphenated)'],
    ['Top rated classes', 'rating'],
  ])('rejects "%s" (%s)', text => {
    expect(textGuardError(text)).not.toBeNull();
  });
  it('accepts teaching uses of words like "leads" (one child leads, the partner follows)', () => {
    expect(textGuardError('One child leads slow movements; the partner mirrors them.')).toBeNull();
  });
  it('accepts plain teaching words', () => {
    expect(textGuardError('Draw a big circle and turn it into a sun, a face and a ball.')).toBeNull();
  });
  it('names the field that failed', () => {
    const p = clone(getPack('drawing'));
    p.activities[0].objective = 'Guaranteed results for every child';
    expect(packGuardErrors(p).join(' ')).toMatch(/activities\[0\]\.objective/);
  });
  it('a roadmap that points at a missing template is rejected', () => {
    const p = clone(getPack('drawing'));
    p.roadmaps[0].weeks[0].templateIds = ['missing-template'];
    expect(packGuardErrors(p).join(' ')).toMatch(/missing-template/);
  });
  it('a physical activity without supervision, age band or equipment is rejected', () => {
    const p = clone(getPack('gymnastics'));
    p.activities[0].supervised = false;
    p.activities[1].ageBands = [];
    p.activities[2].equipment = [];
    const errors = packGuardErrors(p).join(' ');
    expect(errors).toMatch(/activities\[0\].*supervised/);
    expect(errors).toMatch(/activities\[1\].*age band/);
    expect(errors).toMatch(/activities\[2\].*equipment/);
  });
  it('a physical pack must be safety checked', () => {
    const p = clone(getPack('gymnastics'));
    p.review.safetyChecked = false;
    expect(packGuardErrors(p).join(' ')).toMatch(/safety/);
  });
  it('stage weights must be positive and every template needs warm-up and close', () => {
    const p = clone(getPack('phonetics'));
    p.sessionTemplates[0].stages = p.sessionTemplates[0].stages.filter(s => s.kind !== 'close');
    p.sessionTemplates[1].stages[0].weight = 0;
    const errors = packGuardErrors(p).join(' ');
    expect(errors).toMatch(/sessionTemplates\[0\].*close/);
    expect(errors).toMatch(/sessionTemplates\[1\].*weight/);
  });
});
