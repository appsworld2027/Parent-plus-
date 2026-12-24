// G+5 (founder directive 16 Dec, replaces the B5 blocking gate): gymnastics, skating and martial arts are FULLY USABLE by every
// coach. A reviewRequired pack carries a visible, NON-BLOCKING notice. Nothing is held, disabled or fail-closed on it. Content
// safety guards (supervision, age band, equipment, gated skills) are separate and unchanged. Fictional data only.
import { describe, expect, it } from 'vitest';
import type { ReleaseState } from '../../src/curriculum';
import { getPack, loadPack, packReleaseState, resolveCurriculum, DRAFT_NOTICE_EN } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
import { tr, NEEDS_NATIVE_REVIEW, STRING_KEYS } from '../../src/identity';
import * as curriculum from '../../src/curriculum';

describe('flag is data for the notice only', () => {
  it.each(['gymnastics', 'skating', 'martial_arts'] as const)('%s carries reviewRequired and is physical', async code => {
    const pack = await PACK_LOADERS[code]!();
    expect(pack.physical).toBe(true);
    expect(pack.review.reviewRequired).toBe(true);
  });
});
describe('packReleaseState: always usable; notice for reviewRequired packs', () => {
  it('flagged pack: usable AND a notice with the founder wording', () => {
    const s = packReleaseState(getPack('gymnastics')) as Extract<ReleaseState, { notice: true }>;
    expect(s.usable).toBe(true);
    expect(s.notice).toBe(true);
    expect(s.noticeKey).toBe('pack.draftNotice');
    expect(s.text).toBe('Draft content: not yet reviewed by a qualified coach. Use your own judgement and supervise children.');
    expect(DRAFT_NOTICE_EN).toBe(s.text);
  });
  it('unflagged pack: usable, no notice', () => {
    expect(packReleaseState(getPack('drawing'))).toEqual({ usable: true, notice: false });
  });
  it('never unusable, whatever the input (no fail-closed hold)', () => {
    for (const bad of [undefined, null, {}, { code: 'gymnastics' }, { code: 'gymnastics', physical: true, review: undefined }] as never[]) {
      expect(packReleaseState(bad).usable).toBe(true);
    }
  });
  it('the blocking gate is gone from the public interface', () => {
    for (const k of ['REAL_FAMILIES_ENABLED', 'COACH_SIGNOFFS', 'validSignOff']) expect(k in curriculum).toBe(false);
  });
});
describe('nothing blocks use or discovery', () => {
  it('getPack returns the real pack, with or without extra arguments', async () => {
    for (const code of ['gymnastics', 'skating', 'martial_arts'] as const) { await loadPack(code); expect(getPack(code).code).toBe(code); }
  });
  it('resolveCurriculum offers a plan and carries no held field', () => {
    const r = resolveCurriculum({ discipline: 'gymnastics', ageBand: '6-8' });
    expect('held' in r).toBe(false);
    expect(r.sequence.length).toBeGreaterThan(0);
  });
});
describe('strings', () => {
  it('pack.draftNotice exists in English (founder wording) and Hindi, and is on the native-review list; old keys are gone', () => {
    expect(STRING_KEYS as readonly string[]).toContain('pack.draftNotice');
    expect(tr('pack.draftNotice' as never, 'en')).toBe(DRAFT_NOTICE_EN);
    expect(tr('pack.draftNotice' as never, 'hi')).toMatch(/[ऀ-ॿ]/);
    expect(NEEDS_NATIVE_REVIEW).toContain('pack.draftNotice');
    expect(STRING_KEYS as readonly string[]).not.toContain('pack.awaitingSignOff.title');
  });
});
