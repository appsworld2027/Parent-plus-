// @vitest-environment happy-dom
// S-23 A note for one child that names another child is refused at approve with "Remove <name>"; nicknames are not detected, so the coach checks.
// Oracle: 05-scenarios.md S-23; prototype v4 `speak` P-4 and A.vsapprove: "Remove Aarav from Ria’s note. Nicknames are not detected, so please check."
// The splitter leg (E-41..E-46, zero cross-child leak) is reused from testing/v4/eval/splitter.eval.test.ts.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { ReviewDraft } from '../../../../src/voice/ReviewDraft';
import { approveVoiceDraft } from '../../../../src/voice/service';
import { blocked } from '../../helpers';
import { draftFromSample, fakeReview, rosterOf, rosters } from './voiceFixtures';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const press = async (n: HTMLElement | null) => { await act(async () => { n!.click(); }); await flush(); };
const type = async (l: string, value: string) => { await act(async () => { const e = el(l) as HTMLTextAreaElement; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })); }); await flush(); };
const disabled = (n: HTMLElement | null) => !!n && ((n as HTMLButtonElement).disabled || n.getAttribute('aria-disabled') === 'true');
const mount = async (p: any) => { await act(async () => { root.render(<ReviewDraft students={rosterOf('P-4')} onFinished={vi.fn()} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const REMOVE = (name: string, child: string) => new RegExp(`Remove ${name} from ${child}.s note\\. Nicknames are not detected, so please check\\.`);
const sent = (f: ReturnType<typeof fakeReview>) => f.of('save_observation').map(c => c.args.note_text);

describe('S-23 cross-child mention', () => {
  it('S-23 T1 P-4: the sentence naming Ria and Aarav is not copied to either child; Kiara keeps her own note; Send is disabled', async () => {
    await mount({ draft: draftFromSample('P-4'), client: fakeReview().client });
    expect((el('Note for Kiara') as HTMLTextAreaElement).value).toBe('Kiara smiled all class.');
    expect(el('Note for Ria')).toBeNull(); expect(el('Note for Aarav')).toBeNull();
    expect((el('Note for Unassigned note 2') as HTMLTextAreaElement).value).toBe('Ria made a bowl, unlike Aarav who found it hard.');
    expect(disabled(el('Send to parents'))).toBe(true);
  });

  blocked('P38', 'S-23 T2 assigning the "unlike Aarav" sentence to Ria and tapping Send is refused with "Remove Aarav from Ria’s note ..." and nothing reaches a family', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-4'), client: f.client });
    await press(el('Assign note 2 to Ria')); await press(el('Send to parents'));
    expect(text(), 'the refusal must name the other child').toMatch(REMOVE('Aarav', 'Ria'));
    expect(sent(f), 'a note naming Aarav must never be saved for Ria').toEqual([]);
    expect(f.of('queue_parent_feedback')).toHaveLength(0);
  }, 'V2');

  blocked('P38', 'S-23 T3 N1 a possessive added by an edit ("Aarav’s") is caught at approve and refused', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-4'), client: f.client });
    await press(el('Assign note 2 to Ria')); await type('Note for Ria', 'Ria made a bowl and Aarav’s was smaller.'); await press(el('Send to parents'));
    expect(text()).toMatch(REMOVE('Aarav', 'Ria')); expect(sent(f)).toEqual([]);
  }, 'V2');

  blocked('P38', 'S-23 T4 N3 a name typed in only after the coach edits a clean note is re-checked on approve and refused', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-4'), client: f.client });
    await type('Note for Kiara', 'Kiara smiled all class, unlike Vihaan.'); await press(el('Send to parents'));
    expect(text()).toMatch(REMOVE('Vihaan', 'Kiara')); expect(sent(f)).toEqual([]);
  }, 'V2');

  blocked('P38', 'S-23 T5 N4 the service refuses the same note when called directly (no screen): the error says "Remove Aarav" and nothing is saved', async () => {
    const f = fakeReview(); let error = '';
    await approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', items: [{ id: 'i1', studentId: 's0', text: 'Ria made a bowl, unlike Aarav who found it hard.', decision: 'approve' }], batchStudents: rosterOf('P-4') }, f.client as any).catch(e => { error = e.message; });
    expect(error).toMatch(REMOVE('Aarav', 'Ria')); expect(f.calls).toEqual([]);
  }, 'V2');

  blocked('P38', 'S-23 T6 N2 a Hindi mention of another child ("आरव" on the Hindi roster) is refused for Aarav’s note', async () => {
    const [aarav, hindi] = [rosters.RH[0], rosters.RH[1]]; const f = fakeReview(); let error = '';
    await approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', items: [{ id: 'i1', studentId: aarav.id, text: `${aarav.name} drew a flower. ${hindi.name} ने मदद की.`, decision: 'approve' }], batchStudents: rosters.RH }, f.client as any).catch(e => { error = e.message; });
    expect(error).toContain(`Remove ${hindi.name}`); expect(f.calls).toEqual([]);
  }, 'V2');

  it('S-23 T7 a note that names only its own child is not refused (no false positive on the child’s own name)', async () => {
    const f = fakeReview();
    const r = await approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', items: [{ id: 'i1', studentId: 's0', text: 'Ria made a bowl and Ria was proud.', decision: 'approve' }], batchStudents: rosterOf('P-4') }, f.client as any);
    expect(r.approved).toEqual(['i1']); expect(f.of('save_observation')).toHaveLength(1);
  });

  it('S-23 T8 a group note naming any child is refused, even a nickname-like capitalised word, and nothing is saved', async () => {
    const f = fakeReview(); let error = '';
    await approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', items: [{ id: 'g1', studentId: null, scope: 'batch', text: 'Everyone worked hard, thanks to Aarav.', decision: 'approve' }], batchStudents: rosterOf('P-4') }, f.client as any).catch(e => { error = e.message; });
    expect(error).toBe('A group note goes to every family, so it cannot name a child. Remove any name (even a nickname) or skip it.'); expect(f.calls).toEqual([]);
  });
});
