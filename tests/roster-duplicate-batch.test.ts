// QA-DEF-2401: the roster save path maps the server's duplicate-name refusal (23505 from saveBatch) to plain copy.
import { describe, expect, it, vi } from 'vitest';
const upsert = vi.hoisted(() => vi.fn());
vi.mock('../src/auth/client', () => ({ supabase: { from: () => ({ upsert }) } }));
import { rosterFailure, saveBatch } from '../src/roster/service';
describe('QA-DEF-2401 roster duplicate batch name', () => {
  it('saveBatch rethrows 23505 as the duplicate-name error and rosterFailure shows the copy', async () => {
    upsert.mockResolvedValueOnce({ error: { code: '23505', message: 'An active batch with this name already exists' } });
    const err = await saveBatch('a', { id: 'b', name: 'Clay Twins', room: '', fee: '' }).catch(e => e);
    expect(err.code).toBe('23505');
    expect(rosterFailure(err, 'The save could not be confirmed.')).toMatch(/^A class with this name already exists\. Reference: /);
  });
  it('other errors keep the fallback copy', () => {
    expect(rosterFailure({ code: '08006' }, 'The save could not be confirmed.')).toMatch(/^The save could not be confirmed\. Reference: /);
  });
});
