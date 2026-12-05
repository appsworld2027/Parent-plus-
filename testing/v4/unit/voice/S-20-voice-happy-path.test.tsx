// @vitest-environment happy-dom
// S-20 Voice feedback happy path, four updates (screen and service legs). Oracle: 05-scenarios.md S-20, prototype v4 `speak` P-1.
// The splitter itself is covered by testing/v4/eval/splitter.eval.test.ts (reused, not repeated). Here: review screen, approve, push text.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { ReviewDraft } from '../../../../src/voice/ReviewDraft';
import { approveVoiceDraft } from '../../../../src/voice/service';
import { pushPayload } from '../../../../supabase/functions/notify-batch/payload';
import { blocked, hasWord } from '../../helpers';
import { draftFromSample, fakeReview, rosterOf } from './voiceFixtures';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const type = async (l: string, value: string) => { await act(async () => { const e = el(l) as HTMLTextAreaElement; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })); }); await flush(); };
const disabled = (l: string) => { const e = el(l) as HTMLButtonElement; return e.disabled || e.getAttribute('aria-disabled') === 'true'; };
const mount = async (p: any) => { await act(async () => { root.render(<ReviewDraft students={rosterOf('P-1')} onFinished={vi.fn()} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

const NAMES = ['Ria', 'Aarav', 'Kiara', 'Vihaan'];
const SENTENCE: Record<string, string> = { Ria: 'Ria rolled her coil all by herself.', Aarav: 'Aarav needed a little help but kept trying.', Kiara: 'Kiara finally touched the clay without hesitation.', Vihaan: 'Vihaan shaped a tiny bowl.' };

describe('S-20 voice happy path: review screen', () => {
  it('S-20 T1 the review shows one editable note per child (Ria, Aarav, Kiara, Vihaan) and one group note, and promises in-app only', async () => {
    await mount({ draft: draftFromSample('P-1'), client: fakeReview().client });
    for (const n of NAMES) expect((el(`Note for ${n}`) as HTMLTextAreaElement).value, n).toBe(SENTENCE[n]);
    expect((el('Note for Whole class note') as HTMLTextAreaElement).value).toBe('Everyone worked hard on pinch pots today.');
    expect(host.querySelectorAll('textarea')).toHaveLength(5);
    expect(text()).toContain('Nothing is sent by WhatsApp');
    expect(host.querySelector('a[href*="wa.me"]')).toBeNull();
    expect(disabled('Send to parents')).toBe(false);
  });

  it('S-20 T2 approve creates four single-child recorded notes plus one group note; each is queued only for its own recipients; the draft closes once', async () => {
    const f = fakeReview(); const done = vi.fn();
    await mount({ draft: draftFromSample('P-1'), client: f.client, onFinished: done });
    await click('Send to parents');
    const saves = f.of('save_observation').map(c => c.args);
    const students = saves.filter(a => a.audience_kind === 'student'); const group = saves.filter(a => a.audience_kind === 'batch');
    expect(students).toHaveLength(4); expect(group).toHaveLength(1);
    for (const n of NAMES) { const a = students.find(s => s.note_text === SENTENCE[n])!; expect(a, n).toBeDefined(); expect(a.recipient_ids, n).toEqual([rosterOf('P-1').find(r => r.name === n)!.id]); expect(a.desired_status).toBe('recorded'); }
    expect(group[0].note_text).toBe('Everyone worked hard on pinch pots today.'); expect([...group[0].recipient_ids].sort()).toEqual(['s0', 's1', 's2', 's3']);
    const queued = f.of('queue_parent_feedback').map(c => c.args);
    expect(queued).toHaveLength(5);
    for (const q of queued) { expect(q.selected_students).toEqual(f.observations.get(q.target_observation)!.recipients); expect(q.target_request).toBe(q.target_observation); }
    const finish = f.of('finish_voice_draft'); expect(finish).toHaveLength(1);
    expect(finish[0].args.approved_items).toHaveLength(5); expect(finish[0].args.skipped_items).toEqual([]);
    expect(f.names().lastIndexOf('queue_parent_feedback')).toBeLessThan(f.names().indexOf('finish_voice_draft'));
    expect(done).toHaveBeenCalledWith('sent');
  });

  it('S-20 T3 no child note names another child: each family update carries only its own child (whole-word check on all four)', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-1'), client: f.client }); await click('Send to parents');
    for (const a of f.of('save_observation').map(c => c.args).filter(c => c.audience_kind === 'student')) {
      const mine = rosterOf('P-1').find(r => r.id === a.recipient_ids[0])!.name;
      expect(hasWord(a.note_text, mine), `${mine} note names the child`).toBe(true);
      for (const other of NAMES.filter(n => n !== mine)) expect(hasWord(a.note_text, other), `${mine} note must not name ${other}`).toBe(false);
    }
    const group = f.of('save_observation').map(c => c.args).find(c => c.audience_kind === 'batch')!;
    for (const n of NAMES) expect(hasWord(group.note_text, n), `group note must not name ${n}`).toBe(false);
  });

  it('S-20 T4 N4 an edit before approve is what is sent (not the draft)', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-1'), client: f.client });
    await type('Note for Aarav', 'Aarav kept trying and finished his pot.'); await click('Send to parents');
    const a = f.of('save_observation').map(c => c.args).find(c => c.recipient_ids[0] === 's1')!;
    expect(a.note_text).toBe('Aarav kept trying and finished his pot.');
    expect(f.of('save_observation').map(c => c.args.note_text)).not.toContain(SENTENCE.Aarav);
  });

  it('S-20 T5 N2 a second tap on Send while the first send is still in flight publishes once (five notes, not ten) and closes the draft once', async () => {
    const f = fakeReview(); let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    const slow = { ...f.client, rpc: async (n: string, a: any) => { if (n === 'save_observation') await gate; return f.client.rpc(n, a); } };
    await mount({ draft: draftFromSample('P-1'), client: slow });
    await click('Send to parents'); await click('Send to parents');   // two separate taps; the first is still waiting on the database
    await act(async () => { release(); }); await flush();
    expect(f.of('save_observation')).toHaveLength(5); expect(f.of('queue_parent_feedback')).toHaveLength(5); expect(f.of('finish_voice_draft')).toHaveLength(1);
    expect(new Set(f.of('save_observation').map(c => c.args.target_observation)).size).toBe(5);
  });

  it('S-20 T6 N1 an empty draft cannot be approved: the screen says so and Send is disabled and sends nothing', async () => {
    const f = fakeReview(); await mount({ draft: { ...draftFromSample('P-1'), items: [] }, client: f.client });
    expect(text()).toContain('No notes were found in this recording.'); expect(disabled('Send to parents')).toBe(true);
    await act(async () => { el('Send to parents')!.click(); }); await flush(); expect(f.calls).toEqual([]);
  });

  blocked('P38', 'S-20 T7 N1 when every note is skipped there is nothing to send: Send is disabled (prototype: "There is nothing to send.")', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-1'), client: f.client });
    for (const n of NAMES) await click(`Skip ${n}`); await click('Skip Whole class note');
    expect(disabled('Send to parents'), 'Send must be disabled when all five notes are skipped').toBe(true);
  }, 'V2');

  blocked('P38', 'S-20 T8 N1 approveVoiceDraft with no approved note is refused ("There is nothing to send.") and closes nothing', async () => {
    const f = fakeReview(); let error = '';
    await approveVoiceDraft({ academy: 'academy-1', batch: 'batch-1', draftId: 'draft-1', items: [], batchStudents: rosterOf('P-1') }, f.client as any).catch(e => { error = String(e.message); });
    expect(error, 'an approve with nothing to send must be refused').toBe('There is nothing to send.');
    expect(f.of('finish_voice_draft')).toHaveLength(0);
  }, 'V2');
});

describe('S-20 push text', () => {
  it('S-20 T9 the push body for a new update is content-free: no child name, no note text', () => {
    const p = pushPayload();
    expect(p.body).toBe('New update from your coach');
    for (const n of NAMES) expect(hasWord(`${p.title} ${p.body} ${p.url}`, n)).toBe(false);
    expect(`${p.title} ${p.body}`).not.toMatch(/coil|clay|bowl|help/i);
  });
});
