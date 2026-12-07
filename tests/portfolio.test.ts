// V7 W5-T2: a child's portfolio lists only media that is ready, shows this child, was approved by the coach, and has consent for this child (incl. parent sharing). Clips are at most 30 seconds. Signed links expire.
import { describe, expect, it } from 'vitest';
import { MAX_CLIP_SECONDS, PORTFOLIO_URL_TTL_SECONDS, checkClip, portfolioFor } from '../src/class-media/portfolio';
import type { ClassMedia, MediaConsent } from '../src/class-media/model';
const m = (id: string, subjects: string[], kind: 'photo' | 'video' = 'photo', state: 'prepared' | 'ready' = 'ready', at = '2026-12-01T10:00:00Z'): ClassMedia => ({ id, session_id: 's', subject_ids: subjects, kind, object_path: `a/s/${id}.jpg`, content_type: 'image/jpeg', byte_size: 1, state, created_at: at });
const c = (id: string, o: Partial<MediaConsent> = {}): MediaConsent => ({ student_id: id, guardian_name: 'Fictional guardian', evidence_note: 'Written', allow_photos: true, allow_videos: true, allow_parent_sharing: true, recorded_at: '2026-11-01T00:00:00Z', ...o });
describe('portfolioFor', () => {
  it('PF-01 lists only approved, ready, consented items for this child, newest first', () => {
    const media = [m('a', ['k']), m('b', ['k'], 'photo', 'ready', '2026-12-03T10:00:00Z'), m('c', ['k'], 'photo', 'prepared'), m('d', ['x']), m('e', ['k'])];
    expect(portfolioFor('k', media, [c('k')], new Set(['a', 'b', 'c', 'd'])).map(x => x.id)).toEqual(['b', 'a']);
  });
  it('PF-02 nothing without consent, without sharing consent, or with an unconsented child pictured too', () => {
    const media = [m('a', ['k'])]; const ok = new Set(['a']);
    expect(portfolioFor('k', media, [], ok)).toEqual([]);
    expect(portfolioFor('k', media, [c('k', { allow_parent_sharing: false })], ok)).toEqual([]);
    expect(portfolioFor('k', media, [c('k', { allow_photos: false })], ok)).toEqual([]);
    expect(portfolioFor('k', [m('g', ['k', 'z'])], [c('k')], new Set(['g']))).toEqual([]);
    expect(portfolioFor('k', [m('v', ['k'], 'video')], [c('k', { allow_videos: false })], new Set(['v']))).toEqual([]);
  });
  it('PF-03 withdrawn approval removes the item', () => { const media = [m('a', ['k'])]; expect(portfolioFor('k', media, [c('k')], new Set(['a'])).length).toBe(1); expect(portfolioFor('k', media, [c('k')], new Set())).toEqual([]); });
});
describe('clips and links', () => {
  it('PF-04 a clip of 30 seconds is accepted; over 30, zero, negative or unknown length is rejected', () => {
    expect(MAX_CLIP_SECONDS).toBe(30); expect(checkClip(30)).toBeNull(); expect(checkClip(12.5)).toBeNull();
    for (const bad of [30.01, 0, -1, NaN, Infinity]) expect(checkClip(bad)).toMatch(/30 seconds/);
  });
  it('PF-05 signed links are short lived', () => { expect(PORTFOLIO_URL_TTL_SECONDS).toBeGreaterThan(0); expect(PORTFOLIO_URL_TTL_SECONDS).toBeLessThanOrEqual(300); });
});
import { approvedMediaIds } from '../src/class-media/portfolio';
describe('approved media (existing coach-reviewed handoffs)', () => {
  const h = (student: string, ids: string[], state = 'awaiting_parent_link') => ({ student_id: student, media_ids: ids, state });
  it('PF-06 approved = media in this child\'s non-cancelled handoffs; other children and cancelled handoffs do not count', () => {
    const set = approvedMediaIds([h('k', ['a', 'b']), h('k', ['c'], 'cancelled'), h('z', ['d'])], 'k');
    expect([...set].sort()).toEqual(['a', 'b']);
  });
  it('PF-07 nothing handed off means nothing approved', () => { expect(approvedMediaIds([], 'k').size).toBe(0); });
});
