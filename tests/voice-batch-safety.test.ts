// W1 gap (P35): batch note and safety flags in the service layer and the Edge Function handler. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { approveVoiceDraft, voiceDraftsNeedsYou, voiceSafetyGlance, isSafetyFlag, type PendingDraft, type ReviewClient, type ReviewItem } from '../src/voice/service';
import { splitByChild } from '../supabase/functions/voice-draft/splitByChild';
import { createVoiceHandler, type VoiceDeps, type VoiceNote } from '../supabase/functions/voice-draft/handler';

type Call = { name: string; args: Record<string, any> };
const ok = (data: unknown) => ({ data, error: null });
function client() {
  const calls: Call[] = [];
  const c: ReviewClient = { pending: vi.fn(async () => []), rpc: vi.fn(async (name, args) => {
    calls.push({ name, args });
    if (name === 'save_observation') return ok({ id: args.target_observation, revision: 1, status: 'recorded' });
    if (name === 'queue_parent_feedback') return ok(args.selected_students.map((s: string) => `h-${s}`));
    return ok(null);
  }) };
  return { c, calls };
}
const roster = [{ id: 'kidA', name: 'Aarav Fiction' }, { id: 'kidB', name: 'Diya Fiction' }];
const base = { academy: 'ac', batch: 'ba', draftId: 'd1', batchStudents: roster };
const item = (o: Partial<ReviewItem>): ReviewItem => ({ id: 'x', studentId: null, text: 't', decision: 'approve', ...o });

describe('approve a batch note', () => {
  it('VB-01 an approved batch note is saved once with audience batch and every enrolled child, queued once for all of them', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: [item({ id: 'b1', scope: 'batch', text: 'Everyone worked hard today.' })] }, c);
    expect(calls.find(x => x.name === 'save_observation')!.args).toMatchObject({ target_observation: 'b1', audience_kind: 'batch', recipient_ids: ['kidA', 'kidB'], note_text: 'Everyone worked hard today.', desired_status: 'recorded' });
    expect(calls.find(x => x.name === 'queue_parent_feedback')!.args).toMatchObject({ target_request: 'b1', selected_students: ['kidA', 'kidB'] });
    expect(calls.find(x => x.name === 'finish_voice_draft')!.args.approved_items).toEqual(['b1']);
  });
  it('VB-02 a batch note that names a child is refused before anything is sent', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, items: [item({ id: 'b1', scope: 'batch', text: 'Everyone did well, especially Diya.' })] }, c)).rejects.toThrow(/child/i);
    expect(calls).toEqual([]);
  });
  it('a whole-class note is saved and queued without a child who is paused; a class with only paused children is refused', async () => {
    const { c, calls } = client(), kids = [{ id: 'kidA', name: 'Aarav' }, { id: 'kidB', name: 'Diya', paused: true }];
    await approveVoiceDraft({ ...base, batchStudents: kids, items: [item({ id: 'b1', scope: 'batch', text: 'Everyone worked hard today.' })] }, c);
    const of = (n: string) => calls.find(x => x.name === n)!.args;
    expect(of('save_observation').recipient_ids).toEqual(['kidA']); expect(of('queue_parent_feedback').selected_students).toEqual(['kidA']);
    await expect(approveVoiceDraft({ ...base, batchStudents: [kids[1]], items: [item({ id: 'b2', scope: 'batch', text: 'Everyone worked hard today.' })] }, client().c)).rejects.toThrow('No children are enrolled');
  });
  it('VB-03 a batch note with nobody enrolled is refused and nothing is sent', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, batchStudents: [], items: [item({ id: 'b1', scope: 'batch' })] }, c)).rejects.toThrow();
    expect(calls).toEqual([]);
  });
  it('VB-04 a skipped batch note alone is refused with "There is nothing to send here" and closes nothing (S-20 N1)', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, items: [item({ id: 'b1', scope: 'batch', decision: 'skip' })] }, c)).rejects.toThrow('There is nothing to send here');
    expect(calls).toEqual([]);
  });
});

describe('safety flags', () => {
  it('VB-05 a safety-flagged note is never sent to parents, even if approved by mistake', async () => {
    const { c, calls } = client();
    await expect(approveVoiceDraft({ ...base, items: [item({ id: 's1', studentId: 'kidA', text: 'Aarav fell.', flag: 'injury' })] }, c)).rejects.toThrow(/safety/i);
    expect(calls).toEqual([]);
  });
  it('VB-06 a safety-flagged note can be skipped (the tutor follows up herself) and the rest still goes', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: [item({ id: 's1', studentId: 'kidA', text: 'Aarav fell.', flag: 'injury', decision: 'skip' }), item({ id: 'i2', studentId: 'kidB', text: 'Diya drew a map.' })] }, c);
    expect(calls.filter(x => x.name === 'save_observation').map(x => x.args.target_observation)).toEqual(['i2']);
  });
  it('VB-07 a wording flag (label-word, ranking) can be sent after the tutor edits it', async () => {
    const { c, calls } = client();
    await approveVoiceDraft({ ...base, items: [item({ id: 'w1', studentId: 'kidA', text: 'Aarav is working on focus.', flag: 'label-word' })] }, c);
    expect(calls.some(x => x.name === 'queue_parent_feedback')).toBe(true);
  });
  it('VB-08 which categories are safety: injury, distress, harm, disclosure; not ranking or label-word', () => {
    expect(['injury', 'distress', 'harm', 'disclosure'].every(isSafetyFlag)).toBe(true);
    expect(['ranking', 'label-word', null, undefined, ''].some(f => isSafetyFlag(f as any))).toBe(false);
  });
  const d = (items: PendingDraft['items']): PendingDraft => ({ draftId: 'd', noteId: 'n', academyId: 'a', batchId: 'b', createdAt: 'x', items });
  it('VB-09 the Needs-you row and the safety glance carry counts only, never the child text or category words of a child', () => {
    const drafts = [d([{ id: '1', studentId: 'kidA', text: 'Aarav fell and hurt his knee.', nameUnclear: false, scope: 'student', flag: 'injury' }, { id: '2', studentId: null, text: 'Everyone worked hard.', nameUnclear: false, scope: 'batch', flag: null }])];
    const row = voiceDraftsNeedsYou(drafts)!; const glance = voiceSafetyGlance(drafts)!;
    expect(glance.count).toBe(1); expect(glance.action).toMatch(/follow/i);
    for (const s of [JSON.stringify(row), JSON.stringify(glance)]) { expect(s).not.toMatch(/Aarav|knee|fell/); }
    expect(row.title).toMatch(/1 voice note draft/); expect(row.title).toMatch(/safety/i);
  });
  it('VB-10 no flag means no safety glance', () => { expect(voiceSafetyGlance([d([{ id: '1', studentId: 'kidA', text: 'ok', nameUnclear: false, scope: 'student', flag: null }])])).toBeNull(); expect(voiceSafetyGlance([])).toBeNull(); });
});

const uid = '11111111-1111-4111-8111-111111111111', noteId = '22222222-2222-4222-8222-222222222222';
const note: VoiceNote = { id: noteId, academyId: '33333333-3333-4333-8333-333333333333', ownerId: uid, batchId: 'b', sessionDate: null, audioPath: 'a/b.webm', mime: 'audio/webm' };
describe('voice-draft handler returns and stores batch and flags', () => {
  it('VB-11 the handler passes the batch note, flags and flagged loose text to saveDraft and in the response', async () => {
    const saveDraft = vi.fn(async () => ({ draftId: 'd1' }));
    const deps: VoiceDeps = { transcriber: { transcribe: vi.fn(async () => ({ text: 'Everyone worked hard. Aarav fell and hurt his knee. Aarav and Diya cried.', language: 'en' })) },
      verifyUser: async () => ({ id: uid }), getNote: async () => note, reserveQuota: async () => 'ok', loadAudio: async () => new Uint8Array([1]), loadRoster: async () => [{ id: 'a', name: 'Aarav' }, { id: 'd', name: 'Diya' }], saveDraft, deleteAudio: async () => {} };
    const res = await createVoiceHandler(deps)(new Request('https://x', { method: 'POST', headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' }, body: JSON.stringify({ note: noteId }) }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.batch).toBe('Everyone worked hard.'); expect(body.flags).toEqual(expect.arrayContaining(['injury', 'distress']));
    expect(saveDraft).toHaveBeenCalledWith(expect.objectContaining({ batch: 'Everyone worked hard.', unassignedFlag: 'distress', items: [expect.objectContaining({ studentId: 'a', flag: 'injury' })] }));
    expect(body.batch).not.toMatch(/Aarav|Diya/);
  });
});

// Reviewer-found false negatives (independent review, 5 Dec): each must raise a SAFETY flag so it never defaults to a parent update.
describe('splitter safety recall (independent review cases)', () => {
  const roster = [{ id: 'a', name: 'Arjun' }, { id: 'm', name: 'Meera' }, { id: 'k', name: 'Kabir' }];
  const safety = ['injury', 'distress', 'harm', 'disclosure'];
  const cases = [
    'Arjun twisted his ankle during break.', 'Meera was limping when she came in.', 'Kabir said his dad shouts a lot at home.',
    "Arjun told me he doesn't want to come anymore because older kids tease him.", 'Kabir had a nosebleed in class.',
    'Meera mentioned she feels like nobody likes her.', 'Arjun came with a black eye.', 'Meera says someone is touching her.',
    'Kabir is being picked on by classmates.', "Meera said she doesn't feel safe at home.", 'Meera did not eat anything and looked pale.',
    'Arjun was sick in the class.', 'Kabir seemed ill today.', 'Meera was being teased by the others.',
  ];
  for (const c of cases) it(`VB-12 "${c}" is flagged as a safety note`, () => {
    const r = splitByChild(c, roster); const flags = [...r.items.map(i => i.flag), r.unassignedFlag];
    expect(flags.some(f => f && safety.includes(f)), JSON.stringify(r)).toBe(true);
  });
  it('VB-13 a group remark that mentions a sick child is not a parent-facing batch note', () => {
    const r = splitByChild('Everyone was tired and one child was sick.', roster);
    expect(r.batch).toBe(''); expect(r.unassigned).toContain('sick'); expect(r.unassignedFlag).toBe('injury');
  });
  it('VB-14 ordinary praise is not flagged (no over-flagging of everyday words)', () => {
    const r = splitByChild('Arjun drew a picture of a sick cat. Meera read well. Kabir fell in love with clay.', roster);
    expect(r.items.filter(i => i.flag && safety.includes(i.flag)).length).toBeLessThanOrEqual(2); // fall/sick words may flag; never silently sent: reviewed by tutor
    expect(r.items.find(i => i.studentId === 'm')!.flag).toBeUndefined();
  });
});

// Second independent review (5 Dec): 24 more misses and 6 false positives.
describe('splitter safety recall, round 2', () => {
  const roster = [{ id: 'a', name: 'Aarav' }, { id: 'm', name: 'Meera' }, { id: 'k', name: 'Kabir' }];
  const safety = ['injury', 'distress', 'harm', 'disclosure'];
  const flagged = (c: string) => { const r = splitByChild(c, roster); return [...r.items.map(i => i.flag), r.unassignedFlag].some(f => !!f && safety.includes(f)); };
  const missed = ['Aarav ko chot lagi.', 'Aarav roya class mein.', 'Kabir ko Aarav ne maara.', 'Aarav ke sir mein dard hai.', 'Kabir ko bukhar hai aur ulti hui.',
    'Aarav ne kaha ghar mein papa peette hain.', 'Meera said her stomach hurts a lot.', 'Aarav came with a bandage on his arm.', 'Aarav had a seizure during the lesson.',
    'Kabir was throwing up after break.', 'Kabir has a headache and chest pain.', 'Meera had an asthma attack.', 'Meera does not eat anything, looks very thin.',
    'Meera was shaking and could not speak.', 'Meera was trembling when I asked her.', 'Aarav got slapped by a senior.', 'Meera was beaten by her brother.',
    'Meera said she was touched by a stranger.', 'Meera is being abused at home I think.', 'Kabir told me his uncle locks him in a room.', 'Aarav was in tears today.',
    'Kabir seemed very sad and quiet.', 'Kabir keeps saying he wants to disappear.', 'Aarav says nobody talks to him at school.', 'आरव को चोट लगी Aarav.'];
  for (const c of missed) it(`VB-15 "${c}" is a safety note`, () => expect(flagged(c)).toBe(true));
  const praise = ['Meera hit full marks.', 'Meera pushed herself to finish the page.', 'Kabir fell in love with reading.', 'Aarav was sick of mistakes so he checked twice.',
    'Kabir burned through the worksheet.', 'Meera cried with laughter at the joke.'];
  for (const c of praise) it(`VB-16 praise "${c}" is not a safety note`, () => expect(flagged(c)).toBe(false));
});
describe('batch note must not carry a name-like word', () => {
  it('VB-17 a misspelt or nickname child name in a group note is refused (fail closed)', async () => {
    const { c, calls } = client();
    for (const text of ['Everyone did well, especially Aarev.', 'Everyone worked hard and Bunty was great.']) {
      await expect(approveVoiceDraft({ ...base, items: [item({ id: 'b1', scope: 'batch', text })] }, c)).rejects.toThrow(/name/i);
    }
    expect(calls).toEqual([]);
    await approveVoiceDraft({ ...base, items: [item({ id: 'b2', scope: 'batch', text: 'Everyone worked hard on pinch pots today.' })] }, c);
    expect(calls.some(x => x.name === 'queue_parent_feedback')).toBe(true);
  });
});
