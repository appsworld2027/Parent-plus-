// V7 W5-T2: loadPortfolio reads handoffs, media and consents for one child and returns only what portfolioFor allows; any failed read throws.
import { describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ fail: '' }));
vi.mock('../src/auth/client', async () => {
  const { fakeSupabase } = await import('./support/fakeSupabase');
  const media = (id: string, subs: string[]) => ({ id, session_id: 's', subject_ids: subs, kind: 'photo', object_path: `p/${id}`, content_type: 'image/jpeg', byte_size: 1, state: 'ready', created_at: '2026-12-01T10:00:00Z' });
  return { supabase: fakeSupabase(c => {
    if (state.fail === c.table) return { error: { code: 'XX000' } };
    if (c.table === 'parent_feedback_handoffs') return { data: [{ student_id: 'k', media_ids: ['a', 'b'], state: 'awaiting_parent_link' }] };
    if (c.table === 'class_media') return { data: [media('a', ['k']), media('b', ['k', 'z'])] };
    if (c.table === 'coach_media_consents') return { data: [{ student_id: 'k', guardian_name: 'G', evidence_note: 'e', allow_photos: true, allow_videos: false, allow_parent_sharing: true, recorded_at: 'x' }] };
    return { data: [] };
  }).client };
});
import { loadPortfolio } from '../src/class-media/service';
describe('loadPortfolio', () => {
  it('PL-01 returns approved items where every pictured child has consent (b shows unconsented child z, so it is left out)', async () => { state.fail = ''; expect((await loadPortfolio('a', 'k')).map(x => x.id)).toEqual(['a']); });
  it('PL-02 a failed read throws so the card shows nothing', async () => { for (const t of ['parent_feedback_handoffs', 'class_media', 'coach_media_consents']) { state.fail = t; await expect(loadPortfolio('a', 'k')).rejects.toBeTruthy(); } state.fail = ''; });
});
