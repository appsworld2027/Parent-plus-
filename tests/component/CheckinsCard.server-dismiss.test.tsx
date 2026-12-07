// @vitest-environment happy-dom
// QA-DEF-2502 / S-37: a dismissal is kept on the server, so a new device or a fresh sign-in still hides the same pair.
// Device storage stays as the offline fallback. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: () => null, setItem: async () => {} } }));
import { CheckinsCard } from '../../src/checkins/CheckinsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { (host.querySelector(`[aria-label="${l}"]`) as HTMLElement).click(); }); await tick(); };
const row = (id: string, name: string, last = 'c16') => ({ studentId: id, name, batchId: 'b', streak: 2, lastSessionId: last, batch: 'Clay' });
const emptyDevice = () => ({ get: async () => null, set: async () => {} });
const server = (initial: string[] = [], fail = false) => { const keys = [...initial]; const calls: unknown[][] = [];
  return { keys, calls, remote: { list: async () => { if (fail) throw new Error('x'); return [...keys]; }, dismiss: async (academy: string, r: { studentId: string; batchId: string; lastSessionId: string }) => { calls.push([academy, r.studentId, r.batchId, r.lastSessionId]); if (fail) throw new Error('x'); keys.push(`${r.studentId}|${r.batchId}|${r.lastSessionId}`); } } }; };
const mount = async (p: Record<string, unknown>) => { await act(async () => { root.render(<CheckinsCard academy="a" academyName="Fictional Arts" timezone="Asia/Kolkata" {...p as any} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('QA-DEF-2502 server-kept dismissals', () => {
  it('dismiss is sent to the server; a fresh device (empty storage) still hides the pair', async () => {
    const srv = server(); const rows = async () => [row('a', 'Aarav Test'), row('b', 'Fictional Tara')];
    await mount({ load: rows, store: emptyDevice(), remote: srv.remote });
    await click('Dismiss for Aarav Test'); expect(srv.calls).toEqual([['a', 'a', 'b', 'c16']]);
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount({ load: rows, store: emptyDevice(), remote: srv.remote });
    expect(host.textContent).not.toContain('Aarav Test · Clay'); expect(host.textContent).toContain('Fictional Tara');
  });
  it('a newer missed class brings the card back', async () => {
    await mount({ load: async () => [row('a', 'Aarav Test', 'c20')], store: emptyDevice(), remote: server(['a|b|c16']).remote });
    expect(host.textContent).toContain('Aarav Test · Clay');
  });
  it('server down: the card still loads, the device copy hides it, and nothing says it failed when the device saved it', async () => {
    const srv = server([], true);
    await mount({ load: async () => [row('a', 'Aarav Test')], store: emptyDevice(), remote: srv.remote });
    expect(host.textContent).toContain('Aarav Test · Clay');
    await click('Dismiss for Aarav Test'); expect(host.textContent).not.toContain('Aarav Test · Clay'); expect(host.textContent).not.toContain('It may return');
  });
  it('both server and device fail: hidden for now, with the honest note', async () => {
    await mount({ load: async () => [row('a', 'Aarav Test')], store: { get: async () => null, set: async () => { throw new Error('x'); } }, remote: server([], true).remote });
    await click('Dismiss for Aarav Test'); expect(host.textContent).toContain('Hidden for now. It may return after you reopen the app.');
  });
});
