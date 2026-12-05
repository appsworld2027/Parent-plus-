// L1: the shell loads an Admin or Coach academy from the database membership and fails closed. Fictional data only.
import { describe, expect, it } from 'vitest';
import { loadStaffAcademy } from '../src/auth/membership';

const row = { id: 'a1', name: 'Fictional A', timezone: 'Asia/Kolkata', currency: 'INR', role: 'admin' };
const client = (res: { data: unknown; error: unknown } | 'throw') => ({ rpc: async (n: string) => { expect(n).toBe('my_staff_academy'); if (res === 'throw') throw new Error('x'); return res; } });
describe('loadStaffAcademy', () => {
  it('returns the academy with the role for an admin or coach', async () => {
    expect(await loadStaffAcademy(client({ data: [row], error: null }))).toEqual({ id: 'a1', name: 'Fictional A', timezone: 'Asia/Kolkata', currency: 'INR', role: 'admin' });
    expect((await loadStaffAcademy(client({ data: [{ ...row, role: 'coach' }], error: null })))?.role).toBe('coach');
  });
  it('returns null when there is no grant', async () => { expect(await loadStaffAcademy(client({ data: [], error: null }))).toBeNull(); expect(await loadStaffAcademy(client({ data: null, error: null }))).toBeNull(); });
  it('never returns an owner or unknown role (fail closed)', async () => {
    for (const role of ['owner', 'assistant', 'root', '', 7]) expect(await loadStaffAcademy(client({ data: [{ ...row, role }], error: null })), String(role)).toBeNull();
  });
  it('rejects malformed rows', async () => { expect(await loadStaffAcademy(client({ data: [{ role: 'admin' }], error: null }))).toBeNull(); });
  it('throws on a database error or a network failure so the caller shows the retry message, never a silent empty shell', async () => {
    await expect(loadStaffAcademy(client({ data: null, error: { message: 'boom' } }))).rejects.toThrow();
    await expect(loadStaffAcademy(client('throw'))).rejects.toThrow();
  });
});
