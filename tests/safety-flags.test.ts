// Track E rules and service (SF-xx). Pure functions plus the RPC wrappers against a fake client.
import { describe, expect, it, vi } from 'vitest';
const rpc = vi.fn();
vi.mock('../src/auth/client', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
import { parseFlags, flagFor, FLAGS_FAILED_MESSAGE } from '../src/safety/flags';
import { checkSafetyCard } from '../src/safety/cardRules';
import { loadSafetyFlags, saveSafetyCard } from '../src/safety/service';

describe('parseFlags', () => {
  it('SF-01 turns rows into a set of student ids', () => { expect([...parseFlags(['a', 'b', 'a'])!].sort()).toEqual(['a', 'b']); });
  it('SF-02 an empty list is a valid empty set; null or undefined is unknown, never "nobody flagged"', () => { expect(parseFlags([])!.size).toBe(0); expect(parseFlags(null)).toBeNull(); expect(parseFlags(undefined)).toBeNull(); });
  it('SF-03 a malformed answer is unknown (null), never "no flags"', () => { expect(parseFlags({ x: 1 })).toBeNull(); expect(parseFlags([1, 'a'])).toBeNull(); });
});
describe('flagFor', () => {
  it('SF-04 flagged / clear / unknown', () => {
    expect(flagFor(new Set(['a']), 'a')).toBe('flagged'); expect(flagFor(new Set(['a']), 'b')).toBe('clear');
    expect(flagFor(null, 'a')).toBe('unknown'); expect(flagFor(undefined, 'a')).toBe('unknown');
  });
  it('SF-05 the failure message never reads as "no notes"', () => { expect(FLAGS_FAILED_MESSAGE).toMatch(/could not load/i); expect(FLAGS_FAILED_MESSAGE).not.toMatch(/no safety notes/i); });
});
describe('checkSafetyCard', () => {
  it('SF-06 needs a contact and the parent agreement', () => {
    expect(checkSafetyCard({ contact: ' ', pickup: '', consent: true }).ok).toBe(false);
    expect(checkSafetyCard({ contact: 'Asha 98450 00000', pickup: '', consent: false })).toMatchObject({ ok: false, message: expect.stringMatching(/agreement/i) });
  });
  it('SF-07 boundaries: contact 200, pickup 300', () => {
    expect(checkSafetyCard({ contact: 'x'.repeat(200), pickup: 'y'.repeat(300), consent: true }).ok).toBe(true);
    expect(checkSafetyCard({ contact: 'x'.repeat(201), pickup: '', consent: true }).ok).toBe(false);
    expect(checkSafetyCard({ contact: 'x', pickup: 'y'.repeat(301), consent: true }).ok).toBe(false);
  });
  it('SF-08 trims text', () => { expect(checkSafetyCard({ contact: ' Asha ', pickup: ' Gran ', consent: true })).toEqual({ ok: true, contact: 'Asha', pickup: 'Gran' }); });
});
describe('service', () => {
  it('SF-09 loadSafetyFlags calls the RPC for the academy and returns a set', async () => {
    rpc.mockResolvedValueOnce({ data: ['s1'], error: null });
    expect([...(await loadSafetyFlags('acad'))!]).toEqual(['s1']); expect(rpc).toHaveBeenCalledWith('student_safety_flags', { target_academy: 'acad' });
  });
  it('SF-10 a failed load throws (so the list can say so)', async () => { rpc.mockResolvedValueOnce({ data: null, error: { code: 'x' } }); await expect(loadSafetyFlags('a')).rejects.toBeTruthy(); });
  it('SF-11 saveSafetyCard sends the arguments the database expects; failure throws', async () => {
    rpc.mockResolvedValueOnce({ error: null }); await saveSafetyCard('s', { contact: 'A', pickup: 'B', consent: true });
    expect(rpc).toHaveBeenLastCalledWith('save_student_safety_card', { target_student: 's', contact_text: 'A', pickup_text: 'B', consent: true });
    rpc.mockResolvedValueOnce({ error: { code: '42501' } }); await expect(saveSafetyCard('s', { contact: 'A', pickup: '', consent: true })).rejects.toBeTruthy();
  });
});
