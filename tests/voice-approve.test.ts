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
    await expect(approveVoiceDraft({ ...base, items: items([{ decision: 'approve' }]) }, c)).rejects.toThrow('Choose who this is about first');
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
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).rejects.toThrow('Could not save the notes, so nothing was sent just now. Try again.');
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
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).rejects.toThrow('Could not save the notes, so nothing was sent just now. Try again.');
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
    await expect(approveVoiceDraft({ ...base, items: [{ id: 'x0', studentId: 'kidA', text: 'Late.', decision: 'approve', assign: true }, ...items()] }, c)).rejects.toThrow('Could not assign a note to that child, so nothing was sent just now. Try again.');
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

describe('G2 fix 4: content-free push and one delivery record per child after approve', () => {
  const PAYLOAD = { title: 'Parent Plus', body: 'New update from your coach', url: '/parent' };
  const withNotify = (over: Partial<ReviewClient> = {}) => { const notify = vi.fn(async () => {}); const r = client({ notify, ...over }); return { ...r, notify }; };
  it('VP-01 one push per approval, after the draft is closed, with exactly the contract payload and the batch id only', async () => {
    const { c, calls, notify } = withNotify();
    await approveVoiceDraft({ ...base, items: items() }, c);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('ba', PAYLOAD);
    expect(calls[calls.length - 1].name).toBe('finish_voice_draft');
    expect(JSON.stringify(notify.mock.calls)).not.toMatch(/Aarav|Diya|read two pages|kidA|kidB/);
  });
  it('VP-02 nothing approved means no push', async () => {
    const { c, notify } = withNotify();
    await expect(approveVoiceDraft({ ...base, items: [{ id: 'i1', studentId: 'kidA', text: 'x', decision: 'skip' }] }, c)).rejects.toThrow('There is nothing to send here');
    expect(notify).not.toHaveBeenCalled();
  });
  it('VP-03 a failed push never fails the approval (the in-app update is the source of truth)', async () => {
    const { c } = withNotify({ notify: vi.fn(async () => { throw new Error('push down'); }) });
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).resolves.toMatchObject({ approved: ['i1', 'i2'] });
  });
  it('VP-05 the coach is told once the update is stored: phone notices that are slow, or never answer, hold up nothing (QA-DEF-13553)', async () => {
    const { c, calls, notify } = withNotify({ notify: vi.fn(() => new Promise<void>(() => undefined)) }), late = Symbol('late');
    const done = await Promise.race([approveVoiceDraft({ ...base, items: items() }, c), new Promise(r => setTimeout(() => r(late), 200))]);
    expect(done).toMatchObject({ approved: ['i1', 'i2'] }); expect(calls[calls.length - 1].name).toBe('finish_voice_draft'); expect(c.notify).toHaveBeenCalledTimes(1); expect(notify).not.toHaveBeenCalled(); // the slow one was asked, once
  });
  it('VP-06 a notice that fails at once or later is no error anywhere', async () => {
    const lost = vi.fn(); process.on('unhandledRejection', lost);
    for (const broken of [() => { throw new Error('no function'); }, () => new Promise<void>((_, no) => setTimeout(() => no(new Error('push down')), 5))]) await expect(approveVoiceDraft({ ...base, items: items() }, withNotify({ notify: vi.fn(broken) as never }).c)).resolves.toMatchObject({ approved: ['i1', 'i2'] });
    await new Promise(r => setTimeout(r, 30)); process.off('unhandledRejection', lost); expect(lost).not.toHaveBeenCalled();
  });
  it('VP-04 no push while the draft could not be closed; the retry sends it once', async () => {
    let fail = true;
    const { c, notify } = withNotify({ rpc: vi.fn(async (name: string, args: any) => {
      if (name === 'finish_voice_draft' && fail) return { data: null, error: new Error('x') };
      if (name === 'save_observation') return ok({ id: args.target_observation, revision: 1, status: 'recorded' });
      if (name === 'queue_parent_feedback') return ok(args.selected_students);
      return ok(null);
    }) });
    await expect(approveVoiceDraft({ ...base, items: items() }, c)).rejects.toThrow(/could not be closed/);
    expect(notify).not.toHaveBeenCalled();
    fail = false; await approveVoiceDraft({ ...base, items: items() }, c);
    expect(notify).toHaveBeenCalledTimes(1);
  });
  it('VP-05 one UpdateDeliveryRecord per child per approved note, sent, with no note text in it', async () => {
    const { c } = withNotify();
    const r = await approveVoiceDraft({ ...base, coachId: 'coach1', now: '2026-12-05T10:00:00Z', items: items() }, c);
    expect(r.deliveries).toEqual([
      { id: 'i1:kidA', updateId: 'i1', childId: 'kidA', coachId: 'coach1', kind: 'feedback', state: 'sent', sentAt: '2026-12-05T10:00:00.000Z', heldAt: null, readAt: null, withdrawnAt: null },
      { id: 'i2:kidB', updateId: 'i2', childId: 'kidB', coachId: 'coach1', kind: 'feedback', state: 'sent', sentAt: '2026-12-05T10:00:00.000Z', heldAt: null, readAt: null, withdrawnAt: null },
    ]);
    expect(JSON.stringify(r.deliveries)).not.toMatch(/read two pages|drew a map/);
  });
  it('VP-06 a whole-class note gets one record for every enrolled child', async () => {
    const { c } = withNotify({ rpc: vi.fn(async (name: string, args: any) => name === 'save_observation' ? ok({ id: args.target_observation, revision: 1, status: 'recorded' }) : name === 'queue_parent_feedback' ? ok(args.selected_students) : ok(null)) });
    const r = await approveVoiceDraft({ ...base, coachId: 'coach1', batchStudents: [{ id: 'kidA', name: 'Aarav' }, { id: 'kidB', name: 'Diya' }], items: [{ id: 'g1', studentId: null, scope: 'batch', text: 'Everyone worked hard today.', decision: 'approve' }] }, c);
    expect(r.deliveries.map(d => d.childId)).toEqual(['kidA', 'kidB']);
    expect(new Set(r.deliveries.map(d => d.id)).size).toBe(2);
  });
  it('VP-07 a safety-flagged note is refused: no record, no push, nothing sent', async () => {
    const { c, calls, notify } = withNotify();
    await expect(approveVoiceDraft({ ...base, items: [{ id: 's1', studentId: 'kidA', text: 'Aarav fell.', flag: 'injury', decision: 'approve' }] }, c)).rejects.toThrow(/safety/i);
    expect(calls).toEqual([]); expect(notify).not.toHaveBeenCalled();
  });
});
describe('G2 fix 7: a child is never named into another family\'s note', () => {
  it('VX-01 a note for one child that names another child of the class is refused and nothing is sent', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, batchStudents: [{ id: 'kidA', name: 'Aarav Rao' }, { id: 'kidB', name: 'Diya Shah' }], items: [{ id: 'i1', studentId: 'kidA', text: 'Aarav shared his book with Diya today.', decision: 'approve' }] }, c)).rejects.toThrow(/This note names another child\. Take that name out\. Nicknames are not detected/);
    expect(calls).toEqual([]);
  });
  it('VX-02 a note naming only its own child (full or first name) still goes', async () => {
    const { c } = client();
    await expect(approveVoiceDraft({ ...base, batchStudents: [{ id: 'kidA', name: 'Aarav Rao' }, { id: 'kidB', name: 'Diya Shah' }], items: [{ id: 'i1', studentId: 'kidA', text: 'Aarav Rao read two pages.', decision: 'approve' }] }, c)).resolves.toBeTruthy();
  });
  it('VX-03 a child outside the class is never in the roster the splitter sees, so a name that is not enrolled is not matched', async () => {
    const { splitByChild } = await import('../supabase/functions/voice-draft/splitByChild');
    const r = splitByChild('Meera read well.', [{ id: 'kidA', name: 'Aarav Rao' }]);
    expect(r.items).toEqual([]); expect(r.unassigned).toBe('Meera read well.');
  });
});

describe('discard removes the blob promptly (G2 fix 1 and 3)', () => {
  it('VD-01 (QA-DEF-6324) the discard queues the blob and asks for no "sweep now": the function accepts only the cron secret or the service key, so the hourly sweep removes it', async () => {
    const sweep = vi.fn(async () => {}); const { c, calls } = client({ sweep } as Partial<ReviewClient>);
    await discardVoiceNote('n1', c);
    expect(calls[0]).toEqual({ name: 'discard_voice_note', args: { target_note: 'n1' } }); expect(sweep).not.toHaveBeenCalled();
  });
  it('VD-02 (QA-DEF-6324) the app never invokes the voice-retention function (a coach token would get 401); ReviewClient has no sweep', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync('src/voice/service.ts', 'utf8');
    expect(src).not.toMatch(/functions\.invoke\(\s*['"]voice-retention/); expect(src).not.toMatch(/sweep\??\(/);
  });
  it('VD-03 if the discard RPC fails the tutor is told', async () => {
    const sweep = vi.fn(async () => {}); const { c } = client({ sweep, rpc: vi.fn(async () => ({ data: null, error: new Error('x') })) } as Partial<ReviewClient>);
    await expect(discardVoiceNote('n1', c)).rejects.toThrow('Could not discard the recording. Try again.'); expect(sweep).not.toHaveBeenCalled();
  });
});
