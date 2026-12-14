// L13 mount 2: studioDepsFor (src/space/mount/service.ts). Plan saves as approved; idea marks go to the saved-items
// RPC; roadmap approval writes the device teaching path and marks the version shared only after the database accepted it.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { studioDepsFor } from '../../src/space/mount/service';
import { buildRoadmap } from '../../src/teaching';
import { pathKey } from '../../src/teachingpath/store';
import { ananya, NOW, TZ } from './fixtures';

const drawing = getPack('drawing');
const kv = () => { const m = new Map<string, string>(); return { m, getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } }; };
const client = (rpc: (name: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message?: string; code?: string } | null }>) => ({ rpc, from: () => ({}) });
const deps = (c: ReturnType<typeof client>, store = kv()) => ({ store, d: studioDepsFor({ client: c, userId: 'coach-ananya', academy: { id: 'acad-1', timezone: TZ }, coachName: 'Ananya Rao', role: 'owner', kv: store, now: () => NOW }) });
const roadmap = () => buildRoadmap({ pack: drawing, batchId: 'a1', sessions: ananya.sessions.filter(s => s.batch_id === 'a1'), now: NOW, timezone: TZ });

describe('studioDepsFor', () => {
  it('savePlan saves the plan as approved through save_session_plan', async () => {
    const rpc = vi.fn(async () => ({ data: 1, error: null }));
    const { d } = deps(client(rpc));
    const r = await d.savePlan({ pack: 'drawing', curriculumVersion: 1, templateId: 't', title: 'T', objective: 'O', minutes: 60, stages: [], materials: [], observe: [], batchId: 'a1', sessionId: 's1' });
    expect(r.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith('save_session_plan', expect.objectContaining({ batch: 'a1', session: 's1', plan_status: 'approved' }));
  });
  it('approveRoadmap: approved, saved on the device and marked shared after the publish succeeds', async () => {
    const rpc = vi.fn(async () => ({ data: 1, error: null }));
    const { d, store } = deps(client(rpc));
    expect(await d.approveRoadmap(roadmap(), drawing)).toEqual({ ok: true });
    const saved = JSON.parse(store.m.get(pathKey('acad-1', 'a1'))!);
    expect(saved.versions).toHaveLength(1);
    expect(saved.versions[0].shared).toBe(true);
  });
  it('approveRoadmap: a failed publish keeps the approval on the device, not shared, and says so', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: { message: 'offline', code: 'X' } }));
    const { d, store } = deps(client(rpc));
    const r = await d.approveRoadmap(roadmap(), drawing);
    expect(r).toEqual({ ok: false, error: 'Approved on this device, but not shared with families yet. Try again.' });
    const saved = JSON.parse(store.m.get(pathKey('acad-1', 'a1'))!);
    expect(saved.versions[0].shared).toBeUndefined();
  });
  it('approveRoadmap: an unreadable device store fails closed with a retry message', async () => {
    const c = client(vi.fn(async () => ({ data: 1, error: null })));
    const store = { getItem: async () => { throw new Error('blocked'); }, setItem: async () => undefined, removeItem: async () => undefined };
    const d = studioDepsFor({ client: c, userId: 'u', academy: { id: 'acad-1' }, coachName: '', role: 'owner', kv: store, now: () => NOW });
    expect(await d.approveRoadmap(roadmap(), drawing)).toEqual({ ok: false, error: 'Could not approve. Try again.' });
  });
});
