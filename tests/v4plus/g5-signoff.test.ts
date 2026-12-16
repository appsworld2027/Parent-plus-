// G+5 condition C-3 (G4-VERDICT; founder rule B5, 15 Dec): physical packs flagged reviewRequired are unusable for real families
// unless a recorded qualified-coach sign-off (name + date) exists. Fail closed. Qualified-coach sign-off is a LAUNCH blocker only:
// while real families are off (the build default) nothing changes. Fictional data only.
import { describe, expect, it } from 'vitest';
import { getPack, loadPack, packReleaseState, REAL_FAMILIES_ENABLED, COACH_SIGNOFFS, PACK_LOADERS, resolveCurriculum } from '../../src/curriculum';
import type { ExpertisePack } from '../../src/curriculum';

const REAL = { realFamilies: true } as const;
const good = { name: 'Test Coach (fictional)', date: '2026-12-20' };

describe('flag coverage: every high-risk physical pack carries reviewRequired', () => {
  it.each(['gymnastics', 'skating', 'martial_arts'] as const)('%s has reviewRequired: true', async code => {
    const pack = await PACK_LOADERS[code]();
    expect(pack.physical).toBe(true);
    expect(pack.review.reviewRequired).toBe(true);
  });
  it('drawing and phonetics are not held', async () => {
    for (const code of ['drawing', 'phonetics'] as const) expect((await PACK_LOADERS[code]()).review.reviewRequired).not.toBe(true);
  });
});

describe('packReleaseState', () => {
  const gym = getPack('gymnastics');
  it('build default: real families are off and nothing is held', () => {
    expect(REAL_FAMILIES_ENABLED).toBe(false);
    expect(packReleaseState(gym)).toEqual({ usable: true, state: 'open' });
  });
  it('real families on, no sign-off recorded: held, with a clear in-app state', () => {
    expect(COACH_SIGNOFFS).toEqual({});
    const s = packReleaseState(gym, REAL) as Extract<ReturnType<typeof packReleaseState>, { usable: false }>;
    expect(s.usable).toBe(false);
    expect(s.state).toBe('awaiting-sign-off');
    expect(s.titleKey).toBe('pack.awaitingSignOff.title');
    expect(s.bodyKey).toBe('pack.awaitingSignOff.body');
    expect(s.title).toMatch(/qualified coach/i);
    expect(s.body).toMatch(/gymnastics/i);
  });
  it('a recorded sign-off (name and date) opens exactly that pack', () => {
    expect(packReleaseState(gym, { ...REAL, signoffs: { gymnastics: good } })).toEqual({ usable: true, state: 'open' });
    expect(packReleaseState(gym, { ...REAL, signoffs: { skating: good } }).usable).toBe(false);
  });
  it.each([
    ['empty name', { name: '', date: '2026-12-20' }],
    ['blank name', { name: '   ', date: '2026-12-20' }],
    ['no date', { name: 'A Coach', date: '' }],
    ['not a real date', { name: 'A Coach', date: '2026-13-45' }],
    ['wrong date shape', { name: 'A Coach', date: '20/12/2026' }],
    ['missing fields', {}],
    ['not an object', 'signed'],
  ])('fails closed on a malformed sign-off: %s', (_n, bad) => {
    expect(packReleaseState(gym, { ...REAL, signoffs: { gymnastics: bad as never } }).usable).toBe(false);
  });
  it('a pack without reviewRequired is open even for real families', () => {
    expect(packReleaseState(getPack('drawing'), REAL)).toEqual({ usable: true, state: 'open' });
  });
  it('fails closed when a physical pack has no readable review', () => {
    const broken = { ...gym, review: undefined } as unknown as ExpertisePack;
    expect(packReleaseState(broken, REAL).usable).toBe(false);
    expect(packReleaseState(broken).usable).toBe(true); // flag-off: unchanged
  });
});

describe('enforcement points', () => {
  it('getPack: held pack resolves to the general pack for real families; unchanged otherwise', () => {
    expect(getPack('gymnastics').code).toBe('gymnastics');
    expect(getPack('gymnastics', REAL).code).toBe('general');
    expect(getPack('gymnastics', { ...REAL, signoffs: { gymnastics: good } }).code).toBe('gymnastics');
    expect(getPack('drawing', REAL).code).toBe('drawing');
  });
  it('getPack: a loaded later pack (skating) is held too', async () => {
    await loadPack('skating');
    expect(getPack('skating').code).toBe('skating');
    expect(getPack('skating', REAL).code).toBe('general');
  });
  it('resolveCurriculum: no held field by default; held with an empty plan for real families', () => {
    const open = resolveCurriculum({ discipline: 'gymnastics', ageBand: '6-8' });
    expect('held' in open).toBe(false);
    expect(open.sequence.length).toBeGreaterThan(0);
    const held = resolveCurriculum({ discipline: 'gymnastics', ageBand: '6-8' }, REAL);
    expect(held.held?.state).toBe('awaiting-sign-off');
    expect(held.sequence).toEqual([]);
    expect(held.pack).toBe('gymnastics');
  });
});
