// S-43 Problem report: emails, numbers, child and parent names and tokens are scrubbed; the coach checks the text before it is sent.
// Sources: 05-scenarios.md S-43, 06-feature-list.md CP-M4, 09-ai-privacy-safeguarding.md (no child content in logs or error reports),
// prototype v4 V.problem / A.prep (placeholders [email] [number] [name] [token]). Fictional data only. Owner of the open parts: P28 (V8 hardening).
//
// CONTRACT proposed by the test author: src/support/rules.ts exports
//   scrubProblemText(text: string, names: string[]): string
// replacing, in this order of concern: e-mail addresses -> "[email]", phone-like numbers (10 to 13 digits, any separators, +91 prefix) -> "[number]",
// every entry of `names` (full name and each part of 3+ letters, whole words only, any script) -> "[name]", token-like strings -> "[token]".
import { describe, expect, it, vi } from 'vitest';
import { blocked } from '../../helpers';

vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { buildProblemReport, checkProblemText } from '../../../../src/support/rules';

type Scrub = (t: string, names: string[]) => string;
async function scrub(): Promise<Scrub> {
  const mod = (await import('../../../../src/support/rules')) as unknown as { scrubProblemText?: Scrub };
  if (typeof mod.scrubProblemText !== 'function') expect.fail('src/support/rules.ts does not export scrubProblemText(text, names) yet');
  return mod.scrubProblemText;
}
const NAMES = ['Ria Sen', 'Meera Sen', 'Aarav Test'];

describe('S-43 what exists today (regression guards: nothing personal may be shared as typed)', () => {
  it('S-43 T1 an e-mail address (aarav@x.com) and a 10-digit number (9876543210) typed into the report are refused, so nothing leaves as typed', () => {
    expect(checkProblemText('Login failed for aarav@x.com')).toBe('Remove emails and phone numbers before sharing.');
    expect(checkProblemText('Call me on 9876543210')).toBe('Remove emails and phone numbers before sharing.');
  });
  it('S-43 T2 the scrubbed placeholders themselves are acceptable text', () => {
    expect(checkProblemText('Login failed for [email] on [number], [name] saw [token]')).toBeNull();
  });
  it('S-43 T3 empty text and text over 500 characters are refused (X1 boundary: 500 passes, 501 does not)', () => {
    expect(checkProblemText('   ')).toBe('Describe what went wrong.');
    const words500 = `${'abcd '.repeat(99)}abcdx`; // 500 characters, no long unbroken run
    expect([...words500]).toHaveLength(500);
    expect(checkProblemText(words500)).toBeNull();
    expect(checkProblemText(`${words500}y`)).toBe('Keep it to 500 characters or fewer.');
  });
  it('S-43 T4 the report body is only the build line and the text', () => {
    expect(buildProblemReport('  Save button did nothing  ', '9.9.9+test')).toBe('Coach Plus problem report\nBuild: 9.9.9+test\n\nSave button did nothing');
  });
  blocked('P28', 'S-43 T5 a Supabase-style secret key (sb_secret_...) typed into the report is refused as a token', () => {
    expect(checkProblemText('my key is sb_secret_Zk3pQ9wX2mLr7TnV5bYcQ8dE')).toBe('Remove keys and tokens before sharing.');
  }, 'V8');
});

describe('S-43 scrubProblemText (fixture: "aarav@x.com", "9876543210", "Ria Sen", "sb_secret_...")', () => {
  blocked('P28', 'S-43 T6 e-mail addresses become [email]', async () => {
    const s = await scrub();
    expect(s('Login failed for aarav@x.com today', NAMES)).toBe('Login failed for [email] today');
    expect(s('a@b.in and c.d+e@f.co.in', [])).toBe('[email] and [email]');
  }, 'V8');
  blocked('P28', 'S-43 T7 phone numbers become [number] (plain, spaced, hyphenated, +91) but dates, times and amounts stay', async () => {
    const s = await scrub();
    expect(s('Called 9876543210', [])).toBe('Called [number]');
    expect(s('Called +91 98765 43210', [])).toBe('Called [number]');
    expect(s('Called 98765-43210', [])).toBe('Called [number]');
    expect(s('Failed at 10:30 on 2026-11-30 for ₹2,000', [])).toBe('Failed at 10:30 on 2026-11-30 for ₹2,000');
  }, 'V8');
  blocked('P28', 'S-43 T8 child and parent names become [name]; the first name alone, in any case, is caught too', async () => {
    const s = await scrub();
    const out = s('Ria Sen could not save. Her mother Meera Sen called; ria tried again', NAMES);
    expect(out).not.toMatch(/ria|meera|sen\b/i);
    expect((out.match(/\[name\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
  }, 'V8');
  blocked('P28', 'S-43 T9 a name inside a longer word is left alone ("Ria" inside "Material" and "Maria")', async () => {
    const s = await scrub();
    expect(s('Material list for Maria and Ria', ['Ria'])).toBe('Material list for Maria and [name]');
  }, 'V8');
  blocked('P28', 'S-43 T10 names in Indian scripts are scrubbed as whole words (आरव ने, but not आरवी)', async () => {
    const s = await scrub();
    expect(s('आरव ने स्क्रीन देखी', ['आरव'])).toBe('[name] ने स्क्रीन देखी');
    expect(s('आरवी ने स्क्रीन देखी', ['आरव'])).toBe('आरवी ने स्क्रीन देखी');
  }, 'V8');
  blocked('P28', 'S-43 T11 token-like strings become [token]: sb_secret_ keys, JWTs (eyJ...), and long random strings', async () => {
    const s = await scrub();
    expect(s('key sb_secret_Zk3pQ9wX2mLr7TnV5bYcQ8dE failed', [])).toBe('key [token] failed');
    expect(s('jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.abcDEF123 failed', [])).toBe('jwt [token] failed');
    expect(s('id 0123456789abcdef0123456789abcdef', [])).toBe('id [token]');
  }, 'V8');
  blocked('P28', 'S-43 T12 scrubbing twice gives the same text, and text with nothing personal is unchanged', async () => {
    const s = await scrub();
    const once = s('Ria Sen: aarav@x.com 9876543210', NAMES);
    expect(s(once, NAMES)).toBe(once);
    expect(s('The Save button did nothing on the Fees screen', NAMES)).toBe('The Save button did nothing on the Fees screen');
  }, 'V8');
  blocked('P28', 'S-43 T13 the scrubbed text passes the existing refusal check, so the coach can confirm and share it', async () => {
    const s = await scrub();
    const out = s('Ria Sen aarav@x.com 9876543210 sb_secret_Zk3pQ9wX2mLr7TnV5bYcQ8dE', NAMES);
    expect(out).toBe('[name] [email] [number] [token]');
    expect(checkProblemText(out)).toBeNull();
  }, 'V8');
});
