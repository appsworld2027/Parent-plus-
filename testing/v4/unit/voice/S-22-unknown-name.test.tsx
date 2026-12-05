// @vitest-environment happy-dom
// S-22 Nickname or unknown name is not guessed: the text goes to unassigned and the coach assigns it.
// Oracle: 05-scenarios.md S-22; prototype v4 `speak` P-3 (roster RA: Ria, Aarav, Kiara, Vihaan; no "Chhotu"). Splitter cases E-13..E-17 are reused from testing/v4/eval.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { ReviewDraft } from '../../../../src/voice/ReviewDraft';
import { blocked } from '../../helpers';
import { draftFromSample, draftFromText, fakeReview, rosterOf } from './voiceFixtures';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const val = (l: string) => (el(l) as HTMLTextAreaElement | null)?.value;
const text = () => host.textContent ?? '';
const flush = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const press = async (n: HTMLElement | null) => { await act(async () => { n!.click(); }); await flush(); };
const disabled = (n: HTMLElement | null) => !!n && ((n as HTMLButtonElement).disabled || n.getAttribute('aria-disabled') === 'true');
const mount = async (p: any) => { await act(async () => { root.render(<ReviewDraft students={rosterOf('P-3')} onFinished={vi.fn()} {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const NOTES = (names: string[]) => names.filter(n => el(`Note for ${n}`));

describe('S-22 unknown name or nickname is not guessed', () => {
  it('S-22 T1 P-3: only Ria has a note; "Chhotu" and "She also helped tidy up" sit unassigned and Send is disabled', async () => {
    await mount({ draft: draftFromSample('P-3'), client: fakeReview().client });
    expect(val('Note for Ria')).toBe('Ria rolled a long coil.');
    expect(NOTES(['Aarav', 'Kiara', 'Vihaan'])).toEqual([]);
    const loose = val('Note for Unassigned note 2')!;
    expect(loose).toContain('Chhotu was very patient with the glaze.'); expect(loose).toContain('She also helped tidy up.');
    expect(text()).toContain('Which child is this for?'); expect(disabled(el('Send to parents'))).toBe(true);
  });

  it('S-22 T2 N1 "She also helped tidy up" never attaches to Ria even though Ria is the child named just before it', async () => {
    await mount({ draft: draftFromText('Ria rolled a coil. She also helped tidy up.', 'RA'), client: fakeReview().client });
    expect(val('Note for Ria')).toBe('Ria rolled a coil.'); expect(val('Note for Ria')).not.toContain('tidy');
    expect(val('Note for Unassigned note 2')).toBe('She also helped tidy up.');
  });

  it('S-22 T3 N2 "Kiki" is not Kiara: nobody gets the note, it waits unassigned', async () => {
    await mount({ draft: draftFromText('Kiki was very patient with the glaze.', 'RA'), client: fakeReview().client });
    expect(NOTES(['Ria', 'Aarav', 'Kiara', 'Vihaan'])).toEqual([]); expect(val('Note for Unassigned note 1')).toBe('Kiki was very patient with the glaze.');
  });

  it('S-22 T4 N3 "Ari" is not Aarav: nobody gets the note, it waits unassigned', async () => {
    await mount({ draft: draftFromText('Ari did well today.', 'RA'), client: fakeReview().client });
    expect(NOTES(['Ria', 'Aarav', 'Kiara', 'Vihaan'])).toEqual([]); expect(val('Note for Unassigned note 1')).toBe('Ari did well today.');
  });

  it('S-22 T5 the coach assigns the Chhotu text to Kiara: only Kiara gets it, Ria keeps her own note, the assignment is saved first', async () => {
    const f = fakeReview(); await mount({ draft: draftFromSample('P-3'), client: f.client });
    await press(el('Assign note 2 to Kiara')); expect(disabled(el('Send to parents'))).toBe(false); await press(el('Send to parents'));
    expect(f.of('assign_voice_draft_item').map(c => c.args)).toEqual([{ target_item: 'item-loose', target_student: 's2' }]);
    const saves = f.of('save_observation').map(c => c.args);
    expect(saves.map(a => a.recipient_ids)).toEqual([['s0'], ['s2']]);
    expect(saves[0].note_text).toBe('Ria rolled a long coil.'); expect(saves[1].note_text).toContain('Chhotu');
    expect(f.names().indexOf('assign_voice_draft_item')).toBeLessThan(f.names().indexOf('save_observation'));
  });

  blocked('P38', 'S-22 T6 each unknown sentence is its own Needs assigning card: P-3 shows "Needs assigning (2)" with "No name on this roster. Not guessed."', async () => {
    await mount({ draft: draftFromSample('P-3'), client: fakeReview().client });
    expect(text()).toContain('Needs assigning (2)');
    expect(text()).toContain('No name on this roster. Not guessed.');
  }, 'V2');
});
