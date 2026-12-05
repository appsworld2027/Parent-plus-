// L1 S-46: seam for the voice lane's unsent drafts. The sign-out warning counts them when a loader is supplied, and the 7-day lock rule is one pure function.
import { describe, expect, it } from 'vitest';
import { unsentSummary, voiceDraftLock, countVoiceDrafts } from '../src/auth/flows';

const DAY = 86_400_000; const NOW = Date.parse('2026-12-10T10:00:00Z');
describe('unsentSummary with voice drafts', () => {
  it('lists voice drafts after attendance and observation, with singular and plural', () => {
    expect(unsentSummary({ attendance: 2, observation: 1, voice: 3 })).toEqual({ warn: true, lines: ['2 unsent attendance drafts', '1 unsent observation draft', '3 unsent voice drafts'] });
    expect(unsentSummary({ attendance: 0, observation: 0, voice: 1 }).lines).toEqual(['1 unsent voice draft']);
  });
  it('voice is optional: existing callers and the empty case are unchanged', () => {
    expect(unsentSummary({ attendance: 0, observation: 0 })).toEqual({ warn: false, lines: [] });
    expect(unsentSummary({ attendance: 0, observation: 0, voice: 0 }).warn).toBe(false);
  });
  it('an unreadable store still gives the cautious warning', () => { expect(unsentSummary({ attendance: 0, observation: 0, voice: 2, unreadable: true }).warn).toBe(true); });
});
describe('voiceDraftLock (7 days, exactly 7 days is still kept)', () => {
  const at = (ms: number) => new Date(NOW - ms).toISOString();
  it('keeps at 1 day, 6d23h59m and exactly 7 days; drops after 7 days', () => {
    expect(voiceDraftLock(at(DAY), NOW)).toBe('locked'); expect(voiceDraftLock(at(7 * DAY - 60_000), NOW)).toBe('locked');
    expect(voiceDraftLock(at(7 * DAY), NOW)).toBe('locked'); expect(voiceDraftLock(at(7 * DAY + 1), NOW)).toBe('expired');
  });
  it('an unreadable or future timestamp fails closed to locked (never silently deletes)', () => { expect(voiceDraftLock('nonsense', NOW)).toBe('locked'); expect(voiceDraftLock(at(-DAY), NOW)).toBe('locked'); });
});
describe('countVoiceDrafts (loader seam)', () => {
  it('counts only unexpired drafts the loader returns for this coach', async () => {
    const mk = (age: number) => ({ createdAt: new Date(NOW - age).toISOString() });
    expect(await countVoiceDrafts(async () => [mk(DAY), mk(8 * DAY), mk(0)], NOW)).toBe(2);
  });
  it('no loader means zero; a failing loader is reported as unreadable (null) so the warning stays cautious', async () => {
    expect(await countVoiceDrafts(undefined, NOW)).toBe(0);
    expect(await countVoiceDrafts(async () => { throw new Error('x'); }, NOW)).toBeNull();
  });
});
