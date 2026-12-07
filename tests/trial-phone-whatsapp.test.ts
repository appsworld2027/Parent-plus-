// QA-DEF-2409: a trial number saved without its country code is not "no phone number"; Indian numbers are normalised to +91 so WhatsApp works. Fictional data.
import { describe, expect, it } from 'vitest';
import { findLoggedTrial, logTrial, noWhatsappReason, trialStoredPhone, trialWhatsappPhone } from '../src/trials/rules';
describe('trialWhatsappPhone', () => {
  it.each([['9000000202', '+919000000202'], ['90000 00202', '+919000000202'], ['09000000202', '+919000000202'], ['919000000202', '+919000000202'], ['+91 90000 00202', '+919000000202'], ['+44 20 7946 0958', '+442079460958']])('%s → %s', (raw, out) => {
    expect(trialWhatsappPhone(raw)).toBe(out);
  });
  it('returns null for missing or unusable numbers', () => {
    expect(trialWhatsappPhone(null)).toBeNull(); expect(trialWhatsappPhone('')).toBeNull(); expect(trialWhatsappPhone('12345')).toBeNull(); expect(trialWhatsappPhone('1234567890')).toBeNull();
  });
});
describe('noWhatsappReason', () => {
  it('says "No phone number saved" only when nothing is saved', () => {
    expect(noWhatsappReason(null, 'reply')).toBe('No phone number saved, so no WhatsApp reply.');
    expect(noWhatsappReason('  ', 'message')).toBe('No phone number saved, so no WhatsApp message.');
  });
  it('asks for the country code when a number is saved but unusable', () => {
    const t = noWhatsappReason('12345', 'reply'); expect(t).not.toContain('No phone number saved'); expect(t).toContain('country code'); expect(t).toContain('+91');
  });
});
describe('trialStoredPhone (P28 follow-up: the enrol same-child guard compares digits)', () => {
  it.each([['9000000202'], ['90000 00202'], ['+91 90000 00202'], ['919000000202'], ['09000000202']])('%s is stored as 9000000202, matching the roster form', raw => { expect(trialStoredPhone(raw)).toBe('9000000202'); });
  it('other numbers and text are stored trimmed and unchanged', () => { expect(trialStoredPhone(' +44 20 7946 0958 ')).toBe('+44 20 7946 0958'); expect(trialStoredPhone('call mum')).toBe('call mum'); });
});
describe('logTrial stores the 10-digit form', () => {
  it('sends a 10-digit Indian number as 10 digits (WhatsApp links add +91 on display), and other text unchanged', async () => {
    const calls: unknown[] = []; const c = { rpc: async (n: string, a?: Record<string, unknown>) => { calls.push([n, a]); return { data: 'r1', error: null }; } };
    await logTrial(c, 'b1', { name: 'Fictional Ria', phone: '9000000202', note: '' });
    await logTrial(c, 'b1', { name: 'Fictional Ria', phone: 'call mum', note: '' });
    expect((calls[0] as [string, Record<string, unknown>])[1].phone_in).toBe('9000000202');
    expect((calls[1] as [string, Record<string, unknown>])[1].phone_in).toBe('call mum');
  });
});

describe('findLoggedTrial (QA-DEF-3601)', () => {
  it('looks for the same child and stored phone in this batch since the given time, and reports the id', async () => {
    const f: unknown[][] = []; const c: any = { select: (...a: unknown[]) => { f.push(['select', ...a]); return c; }, eq: (...a: unknown[]) => { f.push(['eq', ...a]); return c; }, gte: (...a: unknown[]) => { f.push(['gte', ...a]); return c; }, limit: () => c,
      then: (r: any) => Promise.resolve({ data: [{ id: 't9' }], error: null }).then(r) };
    expect(await findLoggedTrial({ from: () => c }, 'a1', 'b1', { name: ' Rohan Test ', phone: '+91 90000 00202', note: '' }, '2026-12-06T10:00:00Z')).toBe('t9');
    expect(f).toContainEqual(['eq', 'child_name', 'Rohan Test']); expect(f).toContainEqual(['eq', 'guardian_phone', '9000000202']); expect(f).toContainEqual(['eq', 'batch_id', 'b1']); expect(f).toContainEqual(['gte', 'created_at', '2026-12-06T10:00:00Z']);
  });
  it('a failed lookup means "not found" (the coach can still save)', async () => {
    const f: unknown[][] = []; const c: any = { select: () => c, eq: () => c, is: (...a: unknown[]) => { f.push(['is', ...a]); return c; }, gte: () => c, limit: () => c, then: (r: any) => Promise.resolve({ data: null, error: { message: 'x' } }).then(r) };
    expect(await findLoggedTrial({ from: () => c }, 'a1', 'b1', { name: 'Rohan Test', phone: '', note: '' }, '2026-12-06T10:00:00Z')).toBeNull();
    expect(f).toContainEqual(['is', 'guardian_phone', null]); // a blank phone is stored as null by log_trial_request
  });
});
