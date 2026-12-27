// Coach Plus B3 sync rules: share approved versions, safe fallback, parent view (TP-30..36).
import { describe, expect, it } from 'vitest';
import { approvePath, emptyPath, saveDraft, markShared, latestUnshared, type Stage } from '../src/teachingpath/path';
import { loadPath, savePathLocal, type KV } from '../src/teachingpath/store';
import { sharePath, pathsForChild, type RpcClient } from '../src/teachingpath/sync';
const st: Stage[] = [{ name: 'Making friends with clay', when: 'First 1-3 months', acts: ['Roll'], signs: ['Smiles'] }];
const approved = () => approvePath(saveDraft(emptyPath('b1'), st, 's'), new Date('2026-11-29T10:00:00Z'));
const kv = (): KV & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: async k => m.get(k) ?? null, setItem: async (k, v) => { m.set(k, v); }, removeItem: async k => { m.delete(k); } }; };
const client = (r: { data?: unknown; error?: unknown } | 'throw'): RpcClient & { calls: [string, unknown][] } => { const calls: [string, unknown][] = []; return { calls, rpc: async (n, a) => { calls.push([n, a]); if (r === 'throw') throw new TypeError('offline'); return { data: r.data ?? null, error: r.error ?? null } as any; } }; };

describe('teaching path sharing', () => {
  it('TP-30 a new approved version is not shared until the database accepts it', () => {
    expect(latestUnshared(approved())?.version).toBe(1);
    expect(latestUnshared(markShared(approved(), 1))).toBeNull();
    expect(latestUnshared(emptyPath('b1'))).toBeNull();
  });
  it('TP-31 sharing sends only the approved stages to the batch, never the draft', async () => {
    const c = client({ data: 1 });
    const withDraft = saveDraft(approved(), [{ ...st[0], name: 'Unapproved idea' }], 's');
    const r = await sharePath(c, withDraft);
    expect(r).toEqual({ ok: true, version: 1 });
    expect(c.calls).toHaveLength(1); expect(c.calls[0][0]).toBe('publish_teaching_path');
    const args = c.calls[0][1] as any; expect(args.target_batch).toBe('b1'); expect(JSON.stringify(args.new_stages)).not.toContain('Unapproved'); expect(args.new_stages[0].name).toBe('Making friends with clay');
  });
  it('TP-32 database error, thrown network failure and missing client all leave a retry (no throw)', async () => {
    expect((await sharePath(client({ error: { message: 'Not available' } }), approved())).ok).toBe(false);
    expect((await sharePath(client('throw'), approved())).ok).toBe(false);
    expect((await sharePath(null, approved())).ok).toBe(false);
  });
  it('TP-33 nothing approved means nothing is sent', async () => {
    const c = client({ data: 1 }); expect((await sharePath(c, saveDraft(emptyPath('b1'), st, 's'))).ok).toBe(false); expect(c.calls).toHaveLength(0);
  });
  it('TP-34 an already shared version is not sent twice', async () => {
    const c = client({ data: 1 }); expect((await sharePath(c, markShared(approved(), 1))).ok).toBe(true); expect(c.calls).toHaveLength(0);
  });
  it('TP-35 the shared flag survives a restart', async () => {
    const s = kv(); await savePathLocal(s, 'a', markShared(approved(), 1));
    expect((await loadPath(s, 'a', 'b1')).versions[0].shared).toBe(true);
  });
  it('TP-36 parent view: only that child\'s rows', () => {
    const rows = [{ batch_id: 'b1', child_id: 'k1', batch_name: 'Clay', version: 2, stages: st, approved_at: 'x' }, { batch_id: 'b2', child_id: 'k2', batch_name: 'Dance', version: 1, stages: st, approved_at: 'x' }];
    expect(pathsForChild(rows, 'k1').map(r => r.batch_name)).toEqual(['Clay']); expect(pathsForChild(rows, 'none')).toEqual([]);
  });
});
describe('a plan that names a child (V6-R-26)', () => {
  it('the coach reads why it was not shared; any other refusal keeps the short line', async () => {
    const said = 'The plan names a child. Every family reads it. Take the name out, then share it again.', path = { batchId: 'b1', draft: null, versions: [{ version: 1, stages: [], approvedAt: '2026-12-23T00:00:00Z' }] } as never;
    const client = (message: string) => ({ rpc: async () => ({ data: null, error: { code: '22023', message } }) });
    expect(await sharePath(client(said), path)).toEqual({ ok: false, reason: said });
    expect(await sharePath(client('Teaching path is not valid'), path)).toEqual({ ok: false, reason: 'Could not share with parents yet.' });
  });
});
