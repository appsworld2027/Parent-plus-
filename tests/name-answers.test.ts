// A word that may be a child's name leaves only with the coach's answer, by every door of the app (V6-R-24, V6-R-27, QA-DEF-13580 to 13583). Fictional names only.
import { describe, expect, it, vi } from 'vitest';
import { about, judge, nothingSaid, saidOf, sayWhyNot } from '../src/shared/nameAnswers';
import { namesIn } from '../src/shared/childNames';
import { NameUnanswered, approveVoiceDraft, namesInNote, otherChildRefusal, type ReviewClient } from '../src/voice/service';
import { sendApproved, type Outgoing } from '../src/v6/students/send';
import { sendSaved, type SavedNote } from '../src/v6/students/ownerReview';
import { sendMessage } from '../src/messages/rules';
import { sendBatchAnnouncement } from '../src/messages/announcementService';

vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ saveStudent: vi.fn() }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira S' }], everyone = [...kids, { id: 'k9', name: 'Rohan' }];
const ASK = { code: 'P0409', message: 'A word may be a child\'s name. Say whether it is, or use another word.' };
const server = (refuse: Record<string, { code: string; message: string }> = {}, extra: Record<string, unknown> = {}) => { const calls: [string, any][] = [];
  const rc: ReviewClient = { pending: async () => [], coachId: async () => 'coach', notify: async () => undefined, rpc: async (name, a: any) => { calls.push([name, a]); if (refuse[name]) return { data: null, error: refuse[name] };
    return { error: null, data: name in extra ? extra[name] : name === 'save_observation' ? { id: a.target_observation, status: 'recorded', revision: 1 } : name === 'queue_parent_feedback' ? a.selected_students : null }; } };
  return { rc, calls, names: () => calls.map(c => c[0]) }; };
const msg = (o: Partial<Outgoing> = {}): Outgoing => ({ id: 'm1', academy: 'a', batch: 'b', child: 'k2', text: 'Mira S danced with Rohanbhai.', starts: [], inClass: kids, everyone, skills: [], milestone: '', ...o });

describe('the coach’s answers for one text', () => {
  const found = namesIn('Rohanbhai and Devbhai sang', ['Rohan', 'Dev']);
  it('one word after the other; ready only when each is an ordinary word', () => {
    let s = nothingSaid; expect(judge(s, 't', found)).toMatchObject({ next: 'Rohanbhai', ready: false, ordinary: [] });
    s = saidOf(s, 't', { Rohanbhai: false }); expect(judge(s, 't', found)).toMatchObject({ next: 'Devbhai', ready: false }); s = saidOf(s, 't', { Devbhai: false }); expect(judge(s, 't', found)).toMatchObject({ next: undefined, ready: true, ordinary: ['Rohanbhai', 'Devbhai'] });
  });
  it('“yes” stops this text; other words are asked afresh', () => { const s = saidOf(nothingSaid, 't', { Rohanbhai: true }); expect(judge(s, 't', found)).toMatchObject({ named: 'Rohanbhai', next: undefined, ready: false }); expect(judge(s, 't!', found)).toMatchObject({ named: undefined, next: 'Rohanbhai' }); });
  it('for another family the same words are asked afresh (P266); a slip can be put right', () => { const s = saidOf(nothingSaid, about('k1', 't'), { Rohanbhai: false, Devbhai: false }); expect(judge(s, about('k1', 't'), found).ready).toBe(true); expect(judge(s, about('k2', 't'), found).ready).toBe(false); expect(judge(s, about(null, 't'), found).ready).toBe(false); const yes = saidOf(nothingSaid, 't', { Rohanbhai: true }); expect(judge(yes, 't', found).undo).toBe('Rohanbhai'); expect(judge(saidOf(yes, 't', { Rohanbhai: false }), 't', found)).toMatchObject({ stopped: false, next: 'Devbhai' }); });
  it('a word only the server knows is asked too', () => { const s = saidOf(nothingSaid, 't', { Devoted: null }), none = { certain: false, ask: [] }; expect(judge(s, 't', none)).toMatchObject({ next: 'Devoted', ready: false }); expect(judge(saidOf(s, 't', { Devoted: false }), 't', none)).toMatchObject({ ordinary: ['Devoted'], ready: true }); });
  it('a name is a name, whatever was said', () => { expect(judge(saidOf(nothingSaid, 't', { Rohan: false }), 't', namesIn('Rohan sang', ['Rohan']))).toMatchObject({ named: 'Rohan', ready: false }); });
});
describe('feedback', () => {
  it('without an answer nothing is asked of the server', async () => { const s = server(); await expect(sendApproved(msg(), s.rc)).rejects.toThrow('Say first whether it is a child’s name.'); await expect(sendApproved(msg({ ordinary: ['rohan'] }), s.rc)).rejects.toThrow(); expect(s.calls).toEqual([]); });
  it('with it the answer goes first, for exactly the words that are saved and sent', async () => {
    const s = server(); await sendApproved(msg({ ordinary: ['Rohanbhai'] }), s.rc); expect(s.names()).toEqual(['v6_ordinary_words', 'save_observation', 'queue_parent_feedback']); expect(s.calls[0][1]).toEqual({ recipient: 'k2', said: 'Mira S danced with Rohanbhai.', words: ['Rohanbhai'] }); expect(s.calls[1][1].note_text).toBe(s.calls[0][1].said);
  });
  it('a text with nothing to ask sends no answer', async () => { const s = server(); await sendApproved(msg({ text: 'Mira S danced.' }), s.rc); expect(s.names()).toEqual(['save_observation', 'queue_parent_feedback']); });
  it('a server that does not know the question yet decides by its own rule', async () => { const s = server({ v6_ordinary_words: { code: 'PGRST202', message: 'no function' } }); await sendApproved(msg({ ordinary: ['Rohanbhai'] }), s.rc); expect(s.names()).toContain('queue_parent_feedback'); });
  it('an answer that was not kept stops it', async () => { const s = server({ v6_ordinary_words: { code: '500', message: 'x' } }); await expect(sendApproved(msg({ ordinary: ['Rohanbhai'] }), s.rc)).rejects.toThrow(); expect(s.names()).toEqual(['v6_ordinary_words']); });
  it('a word only the server knows (an invited coach): the refusal carries it to the question', async () => {
    const s = server({ save_observation: ASK }, { v6_words_to_ask: ['devoted'] }), e = await sendApproved(msg({ text: 'Mira S was devoted.' }), s.rc).catch(x => x); expect(e).toBeInstanceOf(NameUnanswered); expect(e).toMatchObject({ item: 'm1', words: ['devoted'] });
    expect(s.calls.at(-1)).toEqual(['v6_words_to_ask', { target_batch: 'b', target_student: 'k2', said: 'Mira S was devoted.' }]);
  });
  it('a class message is answered for the academy', async () => { const s = server(); await sendApproved(msg({ child: null, text: 'We danced, rohanbhai too.', ordinary: ['rohanbhai'] }), s.rc); expect(s.calls[0][1].recipient).toBe('a'); });
  it('the second note is stopped: the coach still reads that the first is with its family (P267)', async () => {
    const calls: string[] = [], rc: ReviewClient = { pending: async () => [], coachId: async () => 'c', notify: async () => undefined, rpc: async (name, a: any) => { calls.push(name); if (name === 'save_observation' && a.target_observation === 'i2') return { data: null, error: ASK }; return { error: null, data: name === 'save_observation' ? { id: a.target_observation, status: 'recorded', revision: 1 } : name === 'queue_parent_feedback' ? a.selected_students : name === 'v6_words_to_ask' ? ['devoted'] : null }; } };
    const note = (id: string, studentId: string, text: string) => ({ id, studentId, text, decision: 'approve' as const }), e = await approveVoiceDraft({ academy: 'a', batch: 'b', draftId: null, items: [note('i1', 'k1', 'Danced.'), note('i2', 'k2', 'Was devoted.')], batchStudents: kids, everyone, ordinary: {} }, rc).catch(x => x);
    expect(e).toBeInstanceOf(NameUnanswered); expect(e.message).toMatch(/^Some notes were already sent to parents.*Say first whether it is a child’s name\.$/s); expect(calls).toContain('queue_parent_feedback');
  });
  it('the server stops it but does not say which word: the coach reads what to do', async () => { const s = server({ save_observation: ASK }, { v6_words_to_ask: null }); await expect(sendApproved(msg({ text: 'Mira S was devoted.' }), s.rc)).rejects.toThrow('Use other words, or a shorter text.'); });
  it('the app’s client hands P0409 on as 40001: the question still comes', async () => { const s = server({ save_observation: { ...ASK, code: '40001' } }, { v6_words_to_ask: ['devoted'] }); await expect(sendApproved(msg({ text: 'Mira S was devoted.' }), s.rc)).rejects.toBeInstanceOf(NameUnanswered); });
  it('a name only the server knows is told as a name', async () => { const s = server({ save_observation: { code: '22023', message: 'This note names another child. Take that name out.' } }); await expect(sendApproved(msg({ text: 'Mira S and Tara danced.' }), s.rc)).rejects.toThrow('This note names another child.'); });
  it('in a group message a capital in the middle is asked, no longer refused; a day or a month is not', async () => {
    expect(namesInNote({ scope: 'batch', studentId: null, text: 'Today we sang Twinkle on Friday in May.' }, everyone)).toEqual({ certain: false, ask: ['Twinkle'] });
    const s = server(), m = msg({ child: null, text: 'Today we sang Twinkle.' }); await expect(sendApproved(m, s.rc)).rejects.toThrow(); expect(s.calls).toEqual([]); await sendApproved({ ...m, ordinary: ['Twinkle'] }, s.rc); expect(s.names()).toContain('queue_parent_feedback');
  });
  it('the earlier screens cannot ask: there a look-alike is refused', async () => {
    expect(otherChildRefusal({ studentId: 'k2', text: 'Mira S danced with Rohanbhai.' }, everyone)).toMatch(/names another child/);
    await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: null, items: [{ id: 'i', studentId: 'k2', text: 'Mira S danced with Rohanbhai.', decision: 'approve' }], batchStudents: kids, everyone }, server().rc)).rejects.toThrow(/names another child/);
  });
});
it('a screen that cannot ask is told the word, not to answer first', async () => {
  const s = server({ save_observation: ASK }, { v6_words_to_ask: ['devoted'] }), item = { id: 'i', studentId: 'k2', text: 'Mira S was devoted.', decision: 'approve' as const };
  await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: null, items: [item], batchStudents: kids, everyone }, s.rc)).rejects.toThrow('“devoted” looks like a child’s name. Write it another way.');
});
it('after the day’s limit the server says neither yes nor no: the coach reads the sentence V6 has for it, and nothing is saved (QA-DEF-13709)', async () => {
  const no = { code: '22023', message: 'Too many questions. Try again tomorrow.' }, s = server({ save_observation: ASK, v6_words_to_ask: no }), item = { id: 'i', studentId: 'k2', text: 'Mira S sat with Quillon.', decision: 'approve' as const };
  await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: null, items: [item], batchStudents: kids, everyone, ordinary: { i: [] } }, s.rc)).rejects.toThrow('A word in this may be a child’s name. Use other words, or a shorter text.');
  expect(await sendBatchAnnouncement(server({ send_batch_announcement: ASK, v6_words_to_ask: no }).rc as never, 'b', 'Quillon is here', [], 'key')).toEqual({ ok: false, reason: 'A word in this may be a child’s name. Use other words, or a shorter text.' });
});
it('the earlier announcement with preview names the word too', async () => {
  const s = server({ send_batch_announcement: ASK }, { v6_words_to_ask: ['devoted'] }); expect(await sendBatchAnnouncement(s.rc as never, 'b', 'A devoted week', [], 'key')).toEqual({ ok: false, reason: '“devoted” looks like a child’s name. Write it another way.' });
  expect(await sendBatchAnnouncement(server({ send_batch_announcement: { code: '500', message: 'x' } }).rc as never, 'b', 'A devoted week', [], 'key')).toEqual({ ok: false, reason: 'Could not send. Your text is kept. Try again.' });
});
it('an earlier screen, which cannot ask, says what stopped the message and never “somebody else changed it” (P280)', async () => {
  const to = { batch: 'b', student: null }, why = (e: unknown, words: unknown) => sayWhyNot(server({}, { v6_words_to_ask: words }).rc, e, to, 'x'); expect(await why({ ...ASK, code: '40001' }, ['Rohanbhai'])).toBe('“Rohanbhai” looks like a child’s name. Write it another way.'); expect(await why(ASK, null)).toMatch(/^A word in this may be/); expect(await why({ code: '40001', message: 'Changed' }, ['x'])).toBeNull();
});
describe('the owner sends what an invited coach saved', () => {
  const note: SavedNote = { id: 'n1', batch: 'b', text: 'Mira S danced with Rohanbhai.', revision: 2, oneChild: true, kids: ['k2'], coach: 'C' }, waiting = { v6_waiting_for_owner: [{ id: 'n1', batch_id: 'b', note: note.text, revision: 2, audience: 'student', student_ids: ['k2'] }] };
  it('the owner answers too', async () => { const s = server({}, waiting); await expect(sendSaved('a', note, everyone, s.rc)).rejects.toThrow(); expect(s.calls).toEqual([]); await sendSaved('a', note, everyone, s.rc, [], ['Rohanbhai']); expect(s.names()).toEqual(['v6_waiting_for_owner', 'v6_ordinary_words', 'queue_parent_feedback']); });
});
describe('the private conversation', () => {
  it('the server says which word; the next try carries the answer', async () => {
    const calls: [string, any][] = [], client = { rpc: async (name: string, a?: any) => { calls.push([name, a]); return name === 'v6_message_words_to_ask' ? { data: ['Rohanbhai'], error: null } : name === 'send_family_message' && !calls.some(c => c[0] === 'v6_ordinary_words') ? { data: null, error: { code: 'P0409', message: 'This message names another child, or a word in it may be a child\'s name. Say whether it is, or use another word.' } } : { data: null, error: null }; } };
    expect(await sendMessage(client, 'l', ' With Rohanbhai ')).toMatchObject({ ok: false, ask: ['Rohanbhai'] }); expect(await sendMessage(client, 'l', ' With Rohanbhai ', undefined, ['Rohanbhai'])).toEqual({ ok: true }); expect(calls.at(-2)).toEqual(['v6_ordinary_words', { recipient: 'l', said: 'With Rohanbhai', words: ['Rohanbhai'] }]);
  });
});
