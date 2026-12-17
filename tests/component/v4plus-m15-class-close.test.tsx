// @vitest-environment happy-dom
// BUILD-PLAN W2.10 (lane L7) M15 audit, 15.04 Smart class closure: after attendance is saved, one card walks the coach through
// topics -> private observations -> a group update preview, in that order, without writing attendance or leaving the app.
// Fictional data only. Detailed rules stay in ClassCloseKit.interact.test.tsx; this proves the whole journey end to end.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
let n = 0; vi.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++n}` }));
const saveObservation = vi.fn(async (..._a: unknown[]) => ({}));
vi.mock('../../src/observations/service', () => ({ saveObservation: (...a: unknown[]) => saveObservation(...a) }));
import { ClassCloseKit } from '../../src/classshare/ClassCloseKit';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { const e = el(l); if (!e) throw new Error(`missing ${l}`); await act(async () => { e.click(); }); await tick(); };
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

describe('15.04 Smart class closure journey', () => {
  it('topics, then private notes for present children, then an in-app group update that names no child', async () => {
    host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
    const roster = [{ id: 'k1', name: 'Fictional Ria' }, { id: 'k2', name: 'Fictional Dev' }];
    await act(async () => { root.render(<ClassCloseKit academy={{ id: 'a1', name: 'Fictional Art Studio', timezone: 'Asia/Kolkata' }} session={{ id: 's1', batch_id: 'b1' }}
      className="Fictional Clay Club" date="2026-12-14" roster={roster} marks={{ k1: 'present', k2: 'absent' }} loadNotes={async () => new Map()} />); });
    await tick();
    const t = () => host.textContent ?? '';
    // Order matches the journey: topics, notice today, group update.
    expect(t().indexOf('What did the class do?')).toBeLessThan(t().indexOf('Notice today'));
    expect(t().indexOf('Notice today')).toBeLessThan(t().indexOf('Class update for the group'));
    // Only the present child is offered for a note; the absent child is not.
    expect(t()).toContain('Fictional Ria'); expect(t()).not.toContain('Fictional Dev');
    await click('Topic: New skill');
    await click('Fictional Ria: Joined in'); await click('Save notes');
    expect(saveObservation).toHaveBeenCalledTimes(1);
    expect((saveObservation.mock.calls[0] as unknown[])[2]).toBe('recorded'); // private, not published
    expect(t()).toContain('Only you can see them.');
    await click('Draft update');
    const draft = (el('Class update text') as HTMLTextAreaElement).value;
    expect(draft.length).toBeGreaterThan(0); expect(draft).not.toContain('Ria');
    await click('Preview update');
    expect(host.querySelector('[data-testid="update-preview"]')).not.toBeNull();
    expect(t()).toContain('Class updates stay inside the app. They are not sent to WhatsApp.');
    expect(t()).not.toMatch(/Save attendance|Share on WhatsApp/);
  });
});
