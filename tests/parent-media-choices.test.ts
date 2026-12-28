// V6.6, 6.6: the parent's own answers with the one about AI. A server that does not have it yet keeps the three questions of before.
import { beforeEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ newer: true, calls: [] as [string, unknown][], fail: null as null | { code: string } }));
vi.mock('../src/auth/client', () => {
  const rows = () => { const q: Record<string, unknown> = {}; for (const k of ['select', 'order', 'eq', 'range']) q[k] = () => q; q.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok); return q; };
  const three = { link_id: 'l1', allow_photos: true, allow_videos: false, allow_parent_sharing: true, source: 'parent_account', recorded_at: 'x' };
  return { supabase: { from: rows, rpc: async (name: string, args?: unknown) => { state.calls.push([name, args]);
    if (/choices/.test(name)) { if (state.fail) return { data: null, error: state.fail }; if (!state.newer) return { data: null, error: { code: 'PGRST202' } }; }
    return { data: name === 'get_parent_media_choices' ? [{ ...three, allow_ai_notes: true }] : name === 'get_parent_media_permissions' ? [three] : [], error: null }; } } };
});
import { loadParentData, saveMediaChoices } from '../src/parent/service';
beforeEach(() => { state.newer = true; state.calls = []; state.fail = null; });
const answers = { photos: true, videos: false, sharing: true, ai: true };

it('reads the four answers', async () => { const d = await loadParentData('f1'); expect(d.aiChoice).toBe(true); expect(d.permissions[0]).toMatchObject({ allow_photos: true, allow_ai_notes: true }); });
it('an older server: three answers, and the question about AI is not asked', async () => { state.newer = false; const d = await loadParentData('f1'); expect(d.aiChoice).toBe(false); expect(d.permissions[0]).toMatchObject({ allow_photos: true, allow_parent_sharing: true }); expect(d.permissions[0].allow_ai_notes).toBeUndefined(); });
it('another failure is a failure, never an older server', async () => { state.fail = { code: '57014' }; await expect(loadParentData('f1')).rejects.toMatchObject({ code: '57014' }); });
it('saves all answers at once, or the three where the fourth is not known', async () => {
  await saveMediaChoices('l1', answers, true); expect(state.calls.at(-1)).toEqual(['parent_media_choices', { p_link: 'l1', p_photos: true, p_videos: false, p_sharing: true, p_ai_notes: true }]);
  await saveMediaChoices('l1', answers, false); expect(state.calls.at(-1)).toEqual(['parent_media_permission', { target_link: 'l1', photos: true, videos: false, sharing: true }]);
});
it('a save that failed is not swallowed', async () => { state.fail = { code: '42501' }; await expect(saveMediaChoices('l1', answers, true)).rejects.toMatchObject({ code: '42501' }); });
