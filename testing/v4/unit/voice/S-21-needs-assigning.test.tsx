// @vitest-environment happy-dom
// S-21 Shared first name goes to Needs assigning; approve is blocked until the coach assigns or discards it.
// Oracle: 05-scenarios.md S-21; prototype v4 `speak` P-2 (roster RB: two children called Ria) and V.speak "Needs assigning (n)" / A.vsapprove.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { ReviewDraft } from '../../../../src/voice/ReviewDraft';
import { approveVoiceDraft } from '../../../../src/voice/service';
import { blocked } from '../../helpers';
import { draftFromSample, draftFromText, fakeReview, rosterOf } from './voiceFixtures';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const byPrefix = (p: string, suffix = '') => [...host.querySelectorAll('[aria-label]')].find(n => n.getAttribute('aria-label')!.startsWith(p) && n.getAttribute('aria-label')!.endsWith(suffix)) as HTMLElement | undefined;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const press = async (n: HTMLElement | null | undefined) => { await act(async () => { n!.click(); }); await flush(); };
const disabled = (n: HTMLElement | null) => !!n && ((n as HTMLButtonElement).disabled || n.getAttribute('aria-disabled') === 'true');
const mount = async (p: any) => { await act(async () => { root.render(<ReviewDraft students={rosterOf('P-2')} onFinished={vi.fn()} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const SEN = 's0', DAS = 's1';   // RB roster: s0 Ria Sen, s1 Ria Das, s2 Aarav, s3 Kiara

describe('S-21 shared first name: the Needs assigning screen', () => {
  it('S-21 T1 "Ria made a lovely flower." is not assigned to either Ria: it waits as an unassigned card and Send is disabled', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-2'), client: f.client });
    expect((el('Note for Aarav') as HTMLTextAreaElement).value).toBe('Aarav was very focused today.');
    expect((el('Note for Unassigned note 3') as HTMLTextAreaElement).value).toBe('Ria made a lovely flower.');
    expect((host.querySelector('[aria-label="Note for Ria Sen"]') ?? host.querySelector('[aria-label="Note for Ria Das"]'))).toBeNull();
    expect(text()).toContain('Which child is this for?');
    expect(disabled(el('Send to parents'))).toBe(true);
    await press(el('Send to parents')); expect(f.calls).toEqual([]);
  });

  blocked('P38', 'S-21 T2 the section is titled "Needs assigning (1)" and says why: "Two children are called Ria. Not guessed."', async () => {
    await mount({ draft: draftFromSample('P-2'), client: fakeReview().client });
    expect(text()).toContain('Needs assigning (1)');
    expect(text()).toContain('Two children are called Ria. Not guessed.');
  }, 'V2');

  blocked('P38', 'S-21 T3 while one item is unassigned the screen tells the coach "Assign or discard 1 unassigned item first."', async () => {
    await mount({ draft: draftFromSample('P-2'), client: fakeReview().client });
    expect(text()).toContain('Assign or discard 1 unassigned item first.');
  }, 'V2');

  for (const [who, id] of [['Ria Sen', SEN], ['Ria Das', DAS]] as const) {
    it(`S-21 T4 N1 assigning the sentence to ${who} enables Send; only ${who} receives it, after the assignment is saved`, async () => {
      const f = fakeReview(); await mount({ draft: draftFromSample('P-2'), client: f.client });
      await press(byPrefix('Assign note', ` to ${who}`)); expect(disabled(el('Send to parents'))).toBe(false);
      await press(el('Send to parents'));
      expect(f.of('assign_voice_draft_item').map(c => c.args)).toEqual([{ target_item: 'item-loose', target_student: id }]);
      const flower = f.of('save_observation').map(c => c.args).filter(a => a.note_text === 'Ria made a lovely flower.');
      expect(flower).toHaveLength(1); expect(flower[0].recipient_ids).toEqual([id]); expect(flower[0].audience_kind).toBe('student');
      expect(f.names().indexOf('assign_voice_draft_item')).toBeLessThan(f.names().indexOf('save_observation'));
      expect(f.of('finish_voice_draft')).toHaveLength(1);
    });
  }

  it('S-21 T5 N2 discarding (skipping) the sentence enables Send, nothing is sent for it, and it is closed as skipped', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-2'), client: f.client });
    await press(el('Skip Unassigned note 3')); expect(disabled(el('Send to parents'))).toBe(false);
    await press(el('Send to parents'));
    expect(f.of('save_observation').map(c => c.args.note_text)).not.toContain('Ria made a lovely flower.');
    expect(f.of('save_observation')).toHaveLength(2);   // Aarav + the group note
    expect(f.of('finish_voice_draft')[0].args.skipped_items).toEqual(['item-loose']);
  });

  it('S-21 T6 N3 the full name "Ria Das" auto-assigns: no Needs assigning card, the note is under Ria Das', async () => {
    await mount({ draft: draftFromText('Ria Das made a lovely flower. Aarav was very focused today.', 'RB'), client: fakeReview().client });
    expect((el('Note for Ria Das') as HTMLTextAreaElement).value).toBe('Ria Das made a lovely flower.');
    expect(text()).not.toContain('Which child is this for?'); expect(disabled(el('Send to parents'))).toBe(false);
  });

  it('S-21 T7 N4 a sentence naming two children ("Ria Sen and Aarav ...") also waits as unassigned and blocks Send', async () => {
    await mount({ draft: draftFromText('Ria Sen and Aarav built a tower together.', 'RB'), client: fakeReview().client });
    expect((el('Note for Unassigned note 1') as HTMLTextAreaElement).value).toBe('Ria Sen and Aarav built a tower together.');
    expect(disabled(el('Send to parents'))).toBe(true);
  });

  it('S-21 T8 X1 the service refuses an approved note with no child even if the screen is bypassed, and sends nothing', async () => {
    const f = fakeReview(); let error = '';
    await approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', items: [{ id: 'item-loose', studentId: null, text: 'A lovely flower was made today.', decision: 'approve' }], batchStudents: rosterOf('P-2') }, f.client as any).catch(e => { error = e.message; });
    expect(error).toBe('Choose a child for every note you approve, or skip it.'); expect(f.calls).toEqual([]);
  });
});
