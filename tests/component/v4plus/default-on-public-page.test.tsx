// QA-DEF-6307 / 6308 / 6328 (17 Dec): QA tested an older build whose flag read the build-time env and a per-coach pref. On the current root V4+ is ON by
// default (#594): the public page, FAQ, enquiry and feedback studio must not depend on EXPO_PUBLIC_PERSONALISED_SPACE being set or on any coach_persona.prefs.
// 6328: coach_persona.prefs.space is no longer an access control (the flag ignores it), so a coach PATCHing it gains or loses nothing.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
import { personalisedSpaceEnabled } from '../../../src/space/flag';
import { publicRefFromPath } from '../../../src/coachpage/PublicCoachPage';

describe('V4+ is on by default and independent of any per-coach setting', () => {
  it('env unset, empty or spaces: on, with no prefs, null prefs or hostile prefs', () => {
    for (const env of [undefined, null, '', '   ']) {
      for (const prefs of [undefined, null, {}, { space: false }, { space: true }, { space: 'off' }]) expect(personalisedSpaceEnabled({ env, prefs })).toBe(true);
    }
  });
  it('only the build-time kill switch turns it off, and a coach pref cannot turn it back on', () => {
    expect(personalisedSpaceEnabled({ env: 'off', prefs: { space: true } })).toBe(false);
    expect(personalisedSpaceEnabled({ env: 'Disabled', prefs: { space: true } })).toBe(false);
  });
  it('a readable /c/<slug> is served with the env unset (default argument reads the real, unset env)', () => {
    const saved = process.env.EXPO_PUBLIC_PERSONALISED_SPACE; delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
    try {
      expect(publicRefFromPath('/c/fictional-clay')).toEqual({ kind: 'slug', ref: 'fictional-clay' });
      expect(publicRefFromPath('/c/fictional-clay/')).toEqual({ kind: 'slug', ref: 'fictional-clay' });
      expect(publicRefFromPath('/c/' + 'a'.repeat(64))).toEqual({ kind: 'token', ref: 'a'.repeat(64) });
    } finally { if (saved !== undefined) process.env.EXPO_PUBLIC_PERSONALISED_SPACE = saved; }
  });
  it('the public page and feedback studio read the flag only from the env (no persona, prefs or coach row)', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['src/coachpage/PublicCoachPage.tsx', 'src/observations/FeedbackStudioMount.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/prefs\??\.space|persona\??\.prefs|loadPersona|coach_persona/);
    }
  });
});
