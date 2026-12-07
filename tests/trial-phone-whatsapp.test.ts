// QA-DEF-2409: a trial number saved without its country code is not "no phone number"; Indian numbers are normalised to +91 so WhatsApp works. Fictional data.
import { describe, expect, it } from 'vitest';
import { logTrial, noWhatsappReason, trialWhatsappPhone } from '../src/trials/rules';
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
describe('logTrial stores a usable number', () => {
  it('sends a 10-digit Indian number as +91…, and other text unchanged', async () => {
    const calls: unknown[] = []; const c = { rpc: async (n: string, a?: Record<string, unknown>) => { calls.push([n, a]); return { data: 'r1', error: null }; } };
    await logTrial(c, 'b1', { name: 'Fictional Ria', phone: '9000000202', note: '' });
    await logTrial(c, 'b1', { name: 'Fictional Ria', phone: 'call mum', note: '' });
    expect((calls[0] as [string, Record<string, unknown>])[1].phone_in).toBe('+919000000202');
    expect((calls[1] as [string, Record<string, unknown>])[1].phone_in).toBe('call mum');
  });
});
