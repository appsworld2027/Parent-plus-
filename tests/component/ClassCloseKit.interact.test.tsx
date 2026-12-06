// @vitest-environment happy-dom
// Browserless INTERACTION tests for the class close kit: real clicks and typing through react-native-web in happy-dom.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
let n = 0; vi.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++n}` }));
const saveObservation = vi.fn(async (..._a: unknown[]) => ({}));
vi.mock('../../src/observations/service', () => ({ saveObservation: (...a: unknown[]) => saveObservation(...a) }));
import { ClassCloseKit, type KitProps } from '../../src/classshare/ClassCloseKit';
import { QUICK_TAPS } from '../../src/classshare/plan';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const academy = { id: 'academy-1', name: 'Fictional Art Studio', timezone: 'Asia/Kolkata' };
const kids = ['Ria', 'Dev', 'Mina', 'Sam', 'Zoe'].map((x, i) => ({ id: `k${i}`, name: `Fictional ${x}` }));
const allPresent = Object.fromEntries(kids.map(k => [k.id, 'present'])) as KitProps['marks'];
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
async function mount(extra: Partial<KitProps> = {}) {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  const props: KitProps = { academy, session: { id: 's1', batch_id: 'b1' }, className: 'Fictional Clay Class', date: '2026-12-05', roster: kids, marks: allPresent,
    loadNotes: async () => new Map(), open: () => {}, ...extra };
  await act(async () => { root.render(<ClassCloseKit {...props} />); }); await tick();
}
const el = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const e = el(label); if (!e) throw new Error(`missing ${label}`); await act(async () => { e.click(); }); await tick(); };
async function type(label: string, value: string) {
  const e = el(label) as HTMLTextAreaElement; if (!e) throw new Error(`missing ${label}`);
  await act(async () => { const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
}
const text = () => host.textContent ?? '';
beforeEach(() => { n = 0; saveObservation.mockClear(); document.body.innerHTML = ''; });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('ClassCloseKit interaction', () => {
  it('SPOT-UI at most 3 children offered, never-noted first; absent children never offered', async () => {
    const notes = new Map([['k0', '2026-11-30T00:00:00Z'], ['k1', '2026-11-01T00:00:00Z']]);
    await mount({ loadNotes: async () => notes, marks: { ...allPresent, k4: 'absent' } });
    const rows = [...host.querySelectorAll('[data-testid="notice-row"]')].map(r => r.textContent ?? '');
    expect(rows).toHaveLength(3); expect(rows[0]).toContain('Fictional Mina'); expect(rows.join()).not.toContain('Fictional Zoe');
  });
  it('AC-12 reads only this academy and only present children; saves private student observations in this academy', async () => {
    const loadNotes = vi.fn(async () => new Map<string, string>());
    await mount({ loadNotes, marks: { ...allPresent, k4: 'absent' } });
    expect(loadNotes).toHaveBeenCalledTimes(1); const [acad, ids] = loadNotes.mock.calls[0] as unknown as [string, Set<string>];
    expect(acad).toBe('academy-1'); expect([...ids].sort()).toEqual(['k0', 'k1', 'k2', 'k3']);
    await click('Fictional Ria: Joined in'); await click('Save notes');
    expect(saveObservation).toHaveBeenCalledTimes(1);
    const [a, draft, status] = saveObservation.mock.calls[0] as unknown as [string, any, string];
    expect(a).toBe('academy-1'); expect(status).toBe('recorded'); expect(draft).toMatchObject({ audience: 'student', recipients: ['k0'], batch: 'b1', session: 's1', note: 'Joined in today.' });
  });
  for (const tap of QUICK_TAPS) it(`TAP-UI "${tap.label}" saves exactly its sentence for that child only`, async () => {
    await mount(); await click(`Fictional Ria: ${tap.label}`); await click('Save notes');
    expect(saveObservation).toHaveBeenCalledTimes(1); expect((saveObservation.mock.calls[0] as any)[1].note).toBe(tap.text);
  });
  it('TAP-UI tapping a chip twice turns it off; no taps means Save notes is disabled and nothing is saved', async () => {
    await mount(); await click('Fictional Ria: Joined in'); await click('Fictional Ria: Joined in');
    expect(el('Save notes')!.getAttribute('aria-disabled')).toBe('true'); await click('Save notes'); expect(saveObservation).not.toHaveBeenCalled();
  });
  it('AC-11 two rapid clicks on Save notes save once', async () => {
    let release: () => void = () => {}; saveObservation.mockImplementationOnce(() => new Promise(r => { release = () => r({}); }));
    await mount(); await click('Fictional Ria: Focused well');
    const b = el('Save notes')!; await act(async () => { b.click(); b.click(); }); await act(async () => { release(); }); await tick();
    expect(saveObservation).toHaveBeenCalledTimes(1);
  });
  it('OFFLINE failed save keeps taps and says so; retry with the same taps reuses the id; changed taps use a fresh id', async () => {
    saveObservation.mockRejectedValueOnce(new Error('offline'));
    await mount(); await click('Fictional Ria: Joined in'); await click('Save notes');
    expect(text()).toContain('could not be saved; your taps are kept'); expect(el('Fictional Ria: Joined in')!.getAttribute('aria-pressed')).toBe('true');
    await click('Save notes'); const first = saveObservation.mock.calls.map((c: any) => c[1].id); expect(first[0]).toBe(first[1]); expect(text()).toContain('Fictional Ria · saved');
  });
  it('OFFLINE changed taps after a failure get a fresh id (no stuck retry)', async () => {
    saveObservation.mockRejectedValueOnce(new Error('offline'));
    await mount(); await click('Fictional Ria: Joined in'); await click('Save notes'); await click('Fictional Ria: Focused well'); await click('Save notes');
    const ids = saveObservation.mock.calls.map((c: any) => c[1].id); expect(ids[0]).not.toBe(ids[1]);
  });
  it('FAIL-LOAD a failed spotlight load says so and still allows the group update', async () => {
    await mount({ loadNotes: async () => { throw new Error('x'); } });
    expect(text()).toContain('Could not pick children to notice'); await type('Class update text', 'We made pots today.'); expect(el('Preview update')!.getAttribute('aria-disabled')).not.toBe('true');
  });
  it('AI-FAIL a failing drafter leaves an empty box and a manual path that still previews', async () => {
    const open = vi.fn(); await mount({ drafter: async () => { throw new Error('model down'); }, open });
    await click('Draft update'); expect(text()).toContain('Drafting did not work'); expect((el('Class update text') as HTMLTextAreaElement).value).toBe('');
    await type('Class update text', 'We rolled clay snakes.'); await click('Preview update');
    expect(el('Share on WhatsApp')).toBeNull(); expect(open).not.toHaveBeenCalled();
  });
  it('AI-DRAFT a draft fills the box but shares nothing until Share on the preview', async () => {
    const open = vi.fn(); await mount({ open }); await click('Draft update');
    expect((el('Class update text') as HTMLTextAreaElement).value).toContain('5 children joined today'); expect(open).not.toHaveBeenCalled(); expect(el('Share on WhatsApp')).toBeNull();
  });
  it('PRIV an AI draft that names ANY academy child is blocked from preview and share', async () => {
    const open = vi.fn(); await mount({ drafter: async () => 'Fictional Ria was brilliant today', open, allNames: ['Fictional Other-Class Child'] });
    await click('Draft update'); expect(text()).toContain('seems to name a child'); expect(el('Preview update')!.getAttribute('aria-disabled')).toBe('true'); expect(open).not.toHaveBeenCalled();
    await type('Class update text', 'Thanks Other-Class'); expect(text()).toContain('seems to name a child');
  });
  it('PREVIEW editing after the preview hides it again so a stale text is never shared', async () => {
    await mount(); await type('Class update text', 'We made pots.'); await click('Preview update'); expect(host.querySelector('[data-testid="update-preview"]')).not.toBeNull();
    await type('Class update text', 'We made pots and cups.'); expect(host.querySelector('[data-testid="update-preview"]')).toBeNull();
  });
  it('EMPTY nobody present: says so, offers no chips, group update still works', async () => {
    await mount({ marks: { k0: 'absent' } }); expect(text()).toContain('No one to notice today'); expect(host.querySelector('[data-testid="notice-row"]')).toBeNull();
  });
  it('A11Y chips are toggle buttons with child and tap in the label; messages that need attention are alerts, success is not', async () => {
    saveObservation.mockRejectedValueOnce(new Error('x')); await mount(); await click('Fictional Ria: Joined in'); await click('Save notes');
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('could not be saved'); await click('Save notes');
    expect(text()).toContain('Saved 1 private note'); expect([...host.querySelectorAll('[role="alert"]')].some(a => /Saved 1/.test(a.textContent ?? ''))).toBe(false);
    expect(el('Fictional Ria: Joined in')!.getAttribute('role')).toBe('button');
  });
  // QA-DEF-3602 (P104): clearing the text, or leaving only spaces, says why Preview is off.
  it('QA-DEF-3602 empty or spaces-only text shows a plain message, not just a disabled Preview', async () => {
    await mount();
    await type('Class update text', 'We rolled clay');
    await type('Class update text', '');
    expect(host.textContent).toContain('Write the class update first.');
    await type('Class update text', '     ');
    expect(host.textContent).toContain('Write the class update first.');
  });
});
