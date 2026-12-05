import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { approveVoiceDraft, discardVoiceNote, loadPendingDrafts, voiceDraftsNeedsYou, type PendingDraft, type ReviewClient, type ReviewItem } from '../src/voice/service';

type Call = { name: string; args: Record<string, any> };
const ok = (data: unknown) => ({ data, error: null });
function client(over: Partial<ReviewClient> = {}) {
  const calls: Call[] = [];
  const c: ReviewClient = {
    rpc: vi.fn(async (name, args) => {
      calls.push({ name, args });
      if (name === 'save_observation') return ok({ id: args.target_observation, revision: 1, status: 'recorded' });
      if (name === 'queue_parent_feedback') return ok([`h-${args.target_observation}`]);
      return ok(null);
    }),
    pending: vi.fn(async () => []),
    ...over,
  };
  return { c, calls };
}
const items = (over: Partial<ReviewItem>[] = []): ReviewItem[] => [
  { id: 'i1', studentId: 'kidA', text: 'Aarav read two pages.', decision: 'approve' },
  { id: 'i2', studentId: 'kidB', text: 'Diya drew a map.', decision: 'approve' },
  ...over.map((o, n) => ({ id: `x${n}`, studentId: null, text: 'Loose words', decision: 'skip' as const, ...o })),
];
const base = { academy: 'ac', batch: 'ba', draftId: 'd1' };

describe('approve voice draft', () => {
  it('VA-01 approving saves one recorded note per child with only that child, queues it for that child, then closes the draft', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: items() }, c);
    const saves = calls.filter(x => x.name === 'save_observation');
    expect(saves.map(s => s.args)).toEqual([
      expect.objectContaining({ target_academy: 'ac', target_observation: 'i1', expected_revision: 0, target_batch: 'ba', target_session: null, audience_kind: 'student', recipient_ids: ['kidA'], note_text: 'Aarav read two pages.', desired_status: 'recorded' }),
      expect.objectContaining({ target_observation: 'i2', recipient_ids: ['kidB'], note_text: 'Diya drew a map.' }),
    ]);
    const queued = calls.filter(x => x.name === 'queue_parent_feedback');
    expect(queued.map(q => q.args)).toEqual([
      { target_academy: 'ac', target_observation: 'i1', expected_revision: 1, target_request: 'i1', selected_students: ['kidA'], selected_media: [] },
      { target_academy: 'ac', target_observation: 'i2', expected_revision: 1, target_request: 'i2', selected_students: ['kidB'], selected_media: [] },
    ]);
    expect(calls[calls.length - 1]).toEqual({ name: 'finish_voice_draft', args: { target_draft: 'd1', approved_items: ['i1', 'i2'], skipped_items: [] } });
  });
  it('VA-02 edited text is what is saved and queued', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: [{ id: 'i1', studentId: 'kidA', text: '  Aarav read two pages and asked why.  ', decision: 'approve' }] }, c);
    expect(calls.find(x => x.name === 'save_observation')!.args.note_text).toBe('Aarav read two pages and asked why.');
  });
  it('VA-03 text with no child blocks approval and nothing is sent', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, items: items([{ decision: 'approve' }]) }, c)).rejects.toThrow('Choose a child for every note you approve, or skip it.');
    expect(calls).toEqual([]);
  });
  it('VA-04 an undecided item blocks approval and nothing is sent', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, items: items([{ decision: null }]) }, c)).rejects.toThrow('Approve or skip every note first.');
    expect(calls).toEqual([]);
  });
  it('VA-05 an approved note with empty text is refused', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, items: [{ id: 'i1', studentId: 'kidA', text: '   ', decision: 'approve' }] }, c)).rejects.toThrow('A note cannot be empty. Write something or skip it.');
    expect(calls).toEqual([]);
  });
  it('VA-06 skipped items are never saved or queued but are reported as skipped; unassigned text can be skipped', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: items([{}]) }, c);
    expect(calls.filter(x => x.name === 'save_observation')).toHaveLength(2);
    expect(calls[calls.length - 1].args.skipped_items).toEqual(['x0']);
  });
  it('VA-07 approving twice uses the same ids and revision, so the second pass cannot create more', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: items() }, c); await approveVoiceDraft({ ...base, items: items() }, c);
    const ids = calls.filter(x => x.name === 'save_observation').map(x => [x.args.target_observation, x.args.expected_revision]);
    expect(ids).toEqual([['i1', 0], ['i2', 0], ['i1', 0], ['i2', 0]]);
    expect(new Set(calls.filter(x => x.name === 'queue_parent_feedback').map(x => x.args.target_request))).toEqual(new Set(['i1', 'i2']));
  });
  it('VA-08 a failed save stops with a plain message, keeps the draft open and never closes it', async () => {
    const { c, calls } = client({ rpc: vi.fn(async (name: string) => (name === 'save_observation' ? { data: null, error: new Error('boom') } : ok(null))) });
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).rejects.toThrow('Could not save the notes. Nothing was sent to parents. Try again.');
    expect(calls).toEqual([]);
    expect((c.rpc as any).mock.calls.map((x: any[]) => x[0])).not.toContain('finish_voice_draft');
  });
  it('VA-09 an unconfirmed parent handoff is an error and the draft stays open', async () => {
    const { c } = client({ rpc: vi.fn(async (name: string, args: any) => name === 'save_observation' ? ok({ id: args.target_observation, revision: 1, status: 'recorded' }) : name === 'queue_parent_feedback' ? ok([]) : ok(null)) });
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).rejects.toThrow('Could not send to parents. Try again.');
    expect((c.rpc as any).mock.calls.map((x: any[]) => x[0])).not.toContain('finish_voice_draft');
  });
  it('VA-10 a save that does not come back recorded is an error', async () => {
    const { c } = client({ rpc: vi.fn(async () => ok({ id: 'zzz', revision: 1, status: 'draft' })) });
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).rejects.toThrow('Could not save the notes. Nothing was sent to parents. Try again.');
  });
  it('VA-11 discard calls discard_voice_note; failure gives a plain message', async () => {
    const { c, calls } = client();
    await discardVoiceNote('n1', c);
    expect(calls).toEqual([{ name: 'discard_voice_note', args: { target_note: 'n1' } }]);
    const bad = client({ rpc: vi.fn(async () => ({ data: null, error: new Error('x') })) });
    await expect(discardVoiceNote('n1', bad.c)).rejects.toThrow('Could not discard the recording. Try again.');
  });
});

describe('review fixes from the independent review', () => {
  it('VA-14 a child chosen for unassigned text is saved on the draft item BEFORE anything reaches a parent', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: [{ id: 'x0', studentId: 'kidA', text: 'Someone was late.', decision: 'approve', assign: true }, ...items().slice(1)] }, c);
    const order = calls.map(x => x.name);
    expect(order[0]).toBe('assign_voice_draft_item');
    expect(calls[0].args).toEqual({ target_item: 'x0', target_student: 'kidA' });
    expect(order.indexOf('assign_voice_draft_item')).toBeLessThan(order.indexOf('save_observation'));
  });
  it('VA-15 a failed assignment stops before any note is saved or sent', async () => {
    const seen: string[] = [];
    const { c } = client({ rpc: vi.fn(async (name: string) => { seen.push(name); return name === 'assign_voice_draft_item' ? { data: null, error: new Error('x') } : ok(null); }) });
    await expect(approveVoiceDraft({ ...base, items: [{ id: 'x0', studentId: 'kidA', text: 'Late.', decision: 'approve', assign: true }, ...items()] }, c)).rejects.toThrow('Could not assign a note to that child. Nothing was sent to parents. Try again.');
    expect(seen).toEqual(['assign_voice_draft_item']);
  });
  it('VA-16 if a later child fails after an earlier one was sent, the message says so and a retry is safe', async () => {
    let n = 0;
    const { c } = client({ rpc: vi.fn(async (name: string, args: any) => {
      if (name === 'save_observation') { n += 1; return n === 2 ? { data: null, error: new Error('boom') } : ok({ id: args.target_observation, revision: 1, status: 'recorded' }); }
      return name === 'queue_parent_feedback' ? ok(['h']) : ok(null);
    }) });
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).rejects.toThrow('Some notes were already sent to parents. Tap send again to finish; nothing is sent twice.');
  });
});

describe('pending drafts and Needs you', () => {
  const draft = (n: number): PendingDraft => ({ draftId: `d${n}`, noteId: `n${n}`, academyId: 'ac', batchId: 'ba', createdAt: '2026-12-05T10:00:00Z', items: [{ id: `i${n}`, studentId: null, text: 'x', nameUnclear: true }] });
  it('VA-12 loads the pending drafts from the client; an error becomes an empty, safe list', async () => {
    expect(await loadPendingDrafts(client({ pending: vi.fn(async () => [draft(1)]) }).c)).toHaveLength(1);
    expect(await loadPendingDrafts(client({ pending: vi.fn(async () => { throw new Error('x'); }) }).c)).toEqual([]);
  });
  it('VA-13 Needs you has no row for zero drafts, singular for one, plural for many, with a next action and no child text', () => {
    expect(voiceDraftsNeedsYou([])).toBeNull();
    expect(voiceDraftsNeedsYou([draft(1)])).toEqual({ count: 1, title: '1 voice note draft to review', action: 'Review and send to parents' });
    const many = voiceDraftsNeedsYou([draft(1), draft(2)])!;
    expect(many.title).toBe('2 voice note drafts to review');
    expect(JSON.stringify(many)).not.toContain('"x"');
  });
});
