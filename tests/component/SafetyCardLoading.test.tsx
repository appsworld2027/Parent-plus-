// @vitest-environment happy-dom
// P267: a safety card saved before the kept one had arrived replaced "who may pick up" with nothing. Until the card is read, or when it cannot be read, nothing can be typed or saved.
// The earlier form and the V6 one use the same rules (src/safety/useSafetyCard.ts). Fictional data only.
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
const save = () => host.querySelector('[aria-label="Save safety card"]') as HTMLElement | null;
const type = async (label: string, value: string) => { await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(label), value); field(label)!.dispatchEvent(new Event('input', { bubbles: true })); }); };
const tap = async () => { await act(async () => { save()!.click(); }); await settle(); };
const later = <T,>() => { let done!: (v: T) => void, fail!: (e: unknown) => void; return { promise: new Promise<T>((r, x) => { done = r; fail = x; }), done: (v: T) => done(v), fail: (e: unknown) => fail(e) }; };
const KEPT = { contact: 'Fictional Aunt 000', pickup: 'Grandmother' };
beforeEach(() => { vi.resetAllMocks(); svc.saveSafetyCard.mockResolvedValue(undefined); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

for (const [look, card] of [['earlier', <SafetyCardForm studentId="s1" />], ['V6', <SafetyNote student="s1" name="Fictional Ria" onBack={() => {}} />]] as const) describe(`${look} safety card`, () => {
  it('while the card is being read, nothing can be typed or saved', async () => {
    const read = later<typeof KEPT>(); svc.loadSafetyCard.mockReturnValue(read.promise); await show(card);
    for (const label of ['Emergency contact', 'Who may pick up']) expect(field(label)?.readOnly ?? true, label).toBe(true);
    if (save()) { expect(save()!.getAttribute('aria-disabled')).toBe('true'); await tap(); } expect(svc.saveSafetyCard).not.toHaveBeenCalled();
    await act(async () => { read.done(KEPT); }); await settle(); expect(field('Emergency contact')!.readOnly).toBe(false); expect(field('Who may pick up')!.value).toBe('Grandmother');
    await type('Emergency contact', 'Fictional Uncle 111'); await tap(); expect(svc.saveSafetyCard.mock.calls).toEqual([['s1', { contact: 'Fictional Uncle 111', pickup: 'Grandmother' }, KEPT]]);
  });
  it('a child without a card can get one once that is known', async () => {
    svc.loadSafetyCard.mockResolvedValue(null); await show(card); expect(field('Emergency contact')!.readOnly).toBe(false);
    await type('Emergency contact', 'Fictional Aunt 000'); await tap(); expect(svc.saveSafetyCard).toHaveBeenCalledTimes(1);
  });
});
describe('the rules themselves', () => {
  let s: ReturnType<typeof useSafetyCard>; const Probe = ({ student }: { student: string }) => { s = useSafetyCard({ studentId: student }); return null; };
  it('refuse to type or save before the card is read, and after a failed read, whoever asks', async () => {
    const read = later<typeof KEPT>(); svc.loadSafetyCard.mockReturnValue(read.promise); await show(<Probe student="s1" />); expect(s.loading).toBe(true);
    await act(async () => { s.typeContact('Fictional Uncle 111'); }); await act(async () => { await s.onSave(); }); expect(s.contact).toBe(''); expect(svc.saveSafetyCard).not.toHaveBeenCalled();
    await act(async () => { read.fail(new Error('offline')); }); await settle(); expect([s.loading, s.loadFailed]).toEqual([false, true]);
    await act(async () => { s.typeContact('Fictional Uncle 111'); }); await act(async () => { await s.onSave(); }); expect(svc.saveSafetyCard).not.toHaveBeenCalled();
  });
  it('another child: the first one’s text is gone and nothing is saved until the second card is read', async () => {
    const second = later<null>(); svc.loadSafetyCard.mockResolvedValueOnce(KEPT).mockReturnValueOnce(second.promise); await show(<Probe student="s1" />); expect(s.pickup).toBe('Grandmother');
    await show(<Probe student="s2" />); expect(s.loading).toBe(true); expect([s.contact, s.pickup]).toEqual(['', '']); await act(async () => { await s.onSave(); }); expect(svc.saveSafetyCard).not.toHaveBeenCalled();
    await act(async () => { second.done(null); }); await settle(); expect([s.loading, s.contact, s.pickup]).toEqual([false, '', '']);
  });
});
