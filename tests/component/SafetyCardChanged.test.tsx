// @vitest-environment happy-dom
// P280, S1: phone A saved a new emergency number; phone B, which had opened the card earlier, changed only the pick-up line, and the old number came back with "Safety card saved".
// Now both cards are shown and the owner chooses, in the earlier form and in the V6 one. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', name: 'Fictional Studio', role: 'owner', timezone: 'Asia/Kolkata' }, session: { user: { id: 'u1' } } }) }));
const svc = vi.hoisted(() => ({ loadSafetyCard: vi.fn(), saveSafetyCard: vi.fn() }));
vi.mock('../../src/safety/service', () => svc);
vi.mock('../../src/v6/extra/FeeRecords', () => ({ FeeRecords: () => null })); // the other screen the index opens, tested on its own
import { SafetyCardForm } from '../../src/safety/SafetyCardForm';
import { useSafetyCard } from '../../src/safety/useSafetyCard';
import { SafetyNote } from '../../src/v6/more';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const shell = { route: null, params: {}, waiting: false, go: vi.fn(), tab: vi.fn(), back: vi.fn(), toast: vi.fn(), hold: vi.fn() } as unknown as Shell;
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const show = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell}>{node}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const field = (label: string) => host.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement | null;
const button = (label: string) => host.querySelector(`[role="button"][aria-label="${label}"]`) as HTMLElement | null;
const save = () => host.querySelector('[aria-label="Save safety card"]') as HTMLElement | null;
const type = async (label: string, value: string) => { await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(label), value); field(label)!.dispatchEvent(new Event('input', { bubbles: true })); }); };
const tap = async (label = 'Save safety card') => { await act(async () => { button(label)!.click(); }); await settle(); };
const refused = (code: string) => Object.assign(new Error(code), { code }), text = () => host.textContent ?? '', off = () => save()!.getAttribute('aria-disabled');
const later = <T,>() => { let done!: (v: T) => void, fail!: (e: unknown) => void; return { promise: new Promise<T>((r, x) => { done = r; fail = x; }), done: (v: T) => done(v), fail: (e: unknown) => fail(e) }; };
const KEPT = { contact: 'Fictional Aunt 000', pickup: 'Grandmother' };
beforeEach(() => { vi.resetAllMocks(); svc.saveSafetyCard.mockResolvedValue(undefined); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

const THEIRS = { contact: 'Fictional Uncle 111', pickup: 'Grandmother' }, CHANGED = 'This card was changed on another phone.', USE_CARD = 'Emergency contact: use what is on the card', USE_TYPED = 'Emergency contact: use what I typed', PICK_TYPED = 'Who may pick up: use what I typed';

for (const [look, card] of [['earlier', <SafetyCardForm studentId="s1" />], ['V6', <SafetyNote student="s1" name="Fictional Ria" onBack={() => {}} />]] as const) describe(`${look} safety card, changed on another phone`, () => {
  /** This phone read KEPT and changes only the pick-up line; the other phone's card is there by now. */
  const quarrel = async (code = 'P0409') => { svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockResolvedValue(THEIRS); svc.saveSafetyCard.mockRejectedValueOnce(refused(code)); await show(card); await type('Who may pick up', 'Neighbour'); await tap(); };
  for (const code of ['P0409', '40001']) it(`${code}: the line this phone did not change shows the new number, never the old one as "What you typed"; nothing is saved before the choice is made`, async () => {
    await quarrel(code); expect(text()).toContain(CHANGED); expect(text()).toContain('Emergency contact now shows what is on the card.'); expect(text()).not.toContain('Safety card saved'); expect(text()).not.toContain('Card saved.');
    expect(field('Emergency contact')!.value).toBe('Fictional Uncle 111'); expect(host.innerHTML).not.toContain('Fictional Aunt 000'); expect(button(USE_TYPED)).toBeNull(); expect(button(USE_CARD)).toBeNull();
    for (const words of ['Grandmother', 'Neighbour']) expect(text(), words).toContain(words); expect(off()).toBe('true'); await tap(); expect(svc.saveSafetyCard).toHaveBeenCalledTimes(1);
  });
  it('the new number and the new pick-up line can both be kept', async () => {
    await quarrel(); await tap(PICK_TYPED); expect(off()).not.toBe('true'); expect([field('Emergency contact')!.value, field('Who may pick up')!.value]).toEqual(['Fictional Uncle 111', 'Neighbour']);
    await tap(); expect(svc.saveSafetyCard).toHaveBeenLastCalledWith('s1', { contact: 'Fictional Uncle 111', pickup: 'Neighbour' }, THEIRS); expect(text()).toContain('Safety card saved');
  });
  it('both phones changed the number: both numbers are shown and the owner chooses', async () => {
    svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockResolvedValue(THEIRS); svc.saveSafetyCard.mockRejectedValueOnce(refused('P0409')); await show(card); await type('Emergency contact', 'Fictional Friend 333'); await tap();
    expect(text()).toContain('Fictional Uncle 111'); expect(text()).toContain('Fictional Friend 333'); expect(text()).not.toContain('now shows'); expect(off()).toBe('true'); await tap(USE_CARD); expect(field('Emergency contact')!.value).toBe('Fictional Uncle 111');
  });
  it('nothing was changed here: the card as it is now is shown, and nothing was saved', async () => {
    svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockResolvedValue(THEIRS); svc.saveSafetyCard.mockRejectedValueOnce(refused('P0409')); await show(card); await tap();
    expect(field('Emergency contact')!.value).toBe('Fictional Uncle 111'); expect(text()).toContain('You now see the card as it is.'); expect(text()).not.toContain('Safety card saved'); expect(host.innerHTML).not.toContain('Fictional Aunt 000'); expect(off()).not.toBe('true');
  });
  it('changed once more meanwhile: asked again, and a line taken from the card follows the card', async () => {
    await quarrel(); await tap(PICK_TYPED); svc.loadSafetyCard.mockResolvedValue({ contact: 'Fictional Cousin 222', pickup: 'Uncle' }); svc.saveSafetyCard.mockRejectedValueOnce(refused('P0409')); await tap();
    expect(field('Emergency contact')!.value).toBe('Fictional Cousin 222'); expect(host.innerHTML).not.toContain('Fictional Uncle 111'); expect(button(PICK_TYPED)).not.toBeNull(); expect(off()).toBe('true');
  });
  it('the other card cannot be read: nothing is saved, the text stays, and it can be tried again', async () => {
    svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(THEIRS); svc.saveSafetyCard.mockRejectedValue(refused('P0409')); await show(card); await type('Who may pick up', 'Neighbour'); await tap();
    expect(text()).toContain('could not be read'); expect(field('Who may pick up')!.value).toBe('Neighbour'); await tap(); expect(svc.saveSafetyCard).toHaveBeenLastCalledWith('s1', { contact: 'Fictional Aunt 000', pickup: 'Neighbour' }, KEPT); expect(button(PICK_TYPED)).not.toBeNull();
  });
  it('"Card saved." is there only while both lines are the saved card', async () => {
    svc.loadSafetyCard.mockResolvedValue(KEPT); await show(card); expect(text()).toContain('Card saved.'); await type('Who may pick up', 'Neighbour'); expect(text()).not.toContain('Card saved.');
    await type('Who may pick up', 'Grandmother'); expect(text()).toContain('Card saved.'); await type('Who may pick up', 'Neighbour'); await tap(); expect(text()).toContain('Card saved.');
  });
  it('a choice that is made but not saved does not read "Card saved."', async () => { await quarrel(); await tap(PICK_TYPED); expect(text()).not.toContain('Card saved.'); });
  it('the card is gone: shown as nothing, and the owner decides', async () => {
    svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockResolvedValue(null); svc.saveSafetyCard.mockRejectedValueOnce(refused('P0409')); await show(card); await type('Who may pick up', ''); await tap(); expect(text()).toContain('Nothing'); await tap(USE_TYPED); await tap(); expect(svc.saveSafetyCard).toHaveBeenLastCalledWith('s1', { contact: 'Fictional Aunt 000', pickup: '' }, null);
  });
  it('after a save, the next one is compared with what was saved', async () => { svc.loadSafetyCard.mockResolvedValue(KEPT); await show(card); await type('Who may pick up', 'Neighbour'); await tap(); await type('Who may pick up', 'Uncle'); await tap(); expect(svc.saveSafetyCard.mock.calls[1][2]).toEqual({ contact: 'Fictional Aunt 000', pickup: 'Neighbour' }); });
});
describe('the rules themselves', () => {
  let s: ReturnType<typeof useSafetyCard>; const Probe = ({ student }: { student: string }) => { s = useSafetyCard({ studentId: student }); return null; };
  it('an answer about the first child never lands on the second one’s card', async () => {
    const answer = later<void>(); svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockResolvedValueOnce(null).mockResolvedValue(THEIRS); svc.saveSafetyCard.mockReturnValueOnce(answer.promise); await show(<Probe student="s1" />); await act(async () => { void s.onSave(); });
    await show(<Probe student="s2" />); expect(s.busy).toBe(false); await act(async () => { answer.fail(refused('P0409')); }); await settle(); expect([s.contact, s.pickup, s.message, s.exists, s.differs]).toEqual(['', '', '', false, []]); expect(svc.loadSafetyCard).toHaveBeenCalledTimes(2);
  });
  it('nothing can be typed while a choice is open', async () => { svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockResolvedValue(THEIRS); svc.saveSafetyCard.mockRejectedValueOnce(refused('P0409')); await show(<Probe student="s1" />); await act(async () => { s.typeContact('Fictional Friend 333'); }); await act(async () => { await s.onSave(); }); await act(async () => { s.typeContact('x'); }); expect(s.contact).toBe('Fictional Friend 333'); });
});
