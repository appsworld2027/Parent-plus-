// W3.2 (8.10, 8.01): load and save of the V4+ page editor over the existing RPCs. Fictional data only.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const calls: [string, unknown][] = []; let replies: Record<string, unknown> = {};
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: async (name: string, args: unknown) => { calls.push([name, args]); const r = replies[name]; if (r instanceof Error) return { data: null, error: r }; return { data: r ?? null, error: null }; } } }));
import { loadMyPageV2, saveEditor } from '../../src/coachpage/editorService';
import { PublishRefused } from '../../src/coachpage/service';

const v1 = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const mine = (over = {}) => ({ eligible: true, status: 'off', token: null, shared_at: null, values: v1, photo_folder: 'f0lder', unpublished_changes: false, removed: [],
  v2: { slug: 'fictional-clay', experience: '', qualifications: '', philosophy: '', teaching_modes: ['home'], programmes: [], contact_channels: [], photo_path: null }, ...over });
beforeEach(() => { calls.length = 0; replies = { get_my_coach_page: mine(), save_coach_page: mine(), save_coach_page_v2: mine() }; });

describe('loadMyPageV2', () => {
  it('splits v1 and v2 and never passes the photo path to the editor values', async () => {
    const m = await loadMyPageV2();
    expect(m.v1).toEqual(v1); expect(m.v2).toEqual({ slug: 'fictional-clay', experience: '', qualifications: '', philosophy: '', teaching_modes: ['home'], programmes: [], contact_channels: [] });
    expect(m.photoFolder).toBe('f0lder'); expect(m.eligible).toBe(true); expect(m.status).toBe('off');
  });
  it('a missing v2 (older server) gives empty v2 values, not a crash', async () => {
    replies.get_my_coach_page = { ...mine(), v2: undefined }; const m = await loadMyPageV2(); expect(m.v2.slug).toBe(''); expect(m.v2.programmes).toEqual([]);
  });
});
describe('saveEditor', () => {
  it('draft: saves v1 then v2, then reloads; never publishes', async () => {
    await saveEditor(v1, (await loadMyPageV2()).v2, false);
    expect(calls.map(c => c[0])).toEqual(['get_my_coach_page', 'save_coach_page', 'save_coach_page_v2', 'get_my_coach_page']);
  });
  it('shared page: republishes through the validated step after the draft is saved', async () => {
    replies.publish_coach_page = { published: true, version: 2, eligible: true, status: 'shared', token: 'a'.repeat(64), values: v1 };
    await saveEditor(v1, (await loadMyPageV2()).v2, true);
    expect(calls.map(c => c[0])).toEqual(['get_my_coach_page', 'save_coach_page', 'save_coach_page_v2', 'publish_coach_page', 'get_my_coach_page']);
  });
  it('a refused publish keeps the draft and surfaces the field errors', async () => {
    replies.publish_coach_page = { published: false, field_errors: { about: 'Do not name children on this page.' } };
    await expect(saveEditor(v1, (await loadMyPageV2()).v2, true)).rejects.toMatchObject({ fieldErrors: { about: 'Do not name children on this page.' } });
    await expect(saveEditor(v1, (await loadMyPageV2()).v2, true)).rejects.toBeInstanceOf(PublishRefused);
  });
  it('a failed v1 save stops before v2 is written', async () => {
    replies.save_coach_page = new Error('boom'); await expect(saveEditor(v1, (await loadMyPageV2()).v2, false)).rejects.toThrow();
    expect(calls.map(c => c[0])).not.toContain('save_coach_page_v2');
  });
});
