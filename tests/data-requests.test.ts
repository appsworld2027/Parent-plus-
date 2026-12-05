// Pure rules and service for ST-01, ST-02, ST-04.
import { describe, expect, it } from 'vitest';
import { buildDataFile, requestAction, KINDS, statusLabel } from '../src/settings/dataRequests';

const ok = (data: unknown) => ({ rpc: async () => ({ data, error: null }) });
describe('data requests', () => {
  it('ST-01 file holds only the coach\'s own students, enrolments and batches, as JSON, with a date', () => {
    const f = buildDataFile('Fictional Arts', '2026-11-30', { students: [{ id: 's', name: 'Fictional Ria', age_years: 8 }], enrolments: [{ student_id: 's', batch_id: 'b', starts_on: '2026-01-01', ends_on: null }], batches: [{ id: 'b', name: 'Clay' }] });
    const j = JSON.parse(f.content); expect(j.academy).toBe('Fictional Arts'); expect(j.exported_on).toBe('2026-11-30'); expect(j.students.length).toBe(1); expect(j.batches[0].name).toBe('Clay');
    expect(f.name).toBe('coach-plus-data-2026-11-30.json'); expect(Object.keys(j)).toEqual(['academy', 'exported_on', 'students', 'enrolments', 'batches']);
  });
  it('ST-01 file name is safe and the file is valid for an empty academy', () => { expect(buildDataFile('A/../b', '2026-11-30', { students: [], enrolments: [], batches: [] }).name).toBe('coach-plus-data-2026-11-30.json'); });
  it('ST-02 a request records once; an existing open request is reported, not an error', async () => {
    expect(KINDS).toEqual(['export', 'closure']);
    expect(await requestAction(ok({ id: 'r1', already: false }), 'academy', 'closure')).toEqual({ ok: true, already: false });
    expect(await requestAction(ok({ id: 'r1', already: true }), 'academy', 'closure')).toEqual({ ok: true, already: true });
  });
  it('ST-04 unknown kind, no client, rpc error and thrown error give a readable refusal', async () => {
    expect((await requestAction(ok({}), 'a', 'delete' as any)).ok).toBe(false);
    expect((await requestAction(null, 'a', 'export')).ok).toBe(false);
    expect(await requestAction({ rpc: async () => ({ data: null, error: { message: 'x' } }) }, 'a', 'export')).toEqual({ ok: false, reason: 'Could not record the request. Nothing was changed.' });
    expect(await requestAction({ rpc: async () => { throw new Error('net'); } }, 'a', 'export')).toEqual({ ok: false, reason: 'Could not record the request. Check the connection and try again. Nothing was changed.' });
  });
  it('ST-02 status wording', () => expect(statusLabel('received')).toBe('Received · awaiting verification'));
});
describe('S-45 verification wording', () => {
  const err = (message: string) => ({ rpc: async () => ({ data: null, error: { message } }) });
  it('a verified request reads "Verified"; an unconfirmed e-mail is told to confirm it, nothing recorded', async () => {
    expect(statusLabel('verified')).toBe('Verified');
    expect(await requestAction(err('Confirm your e-mail address first'), 'a', 'closure')).toEqual({ ok: false, reason: 'Confirm your e-mail address first. Nothing was recorded.' });
    expect(await requestAction(err('boom'), 'a', 'closure')).toEqual({ ok: false, reason: 'Could not record the request. Nothing was changed.' });
  });
});
