// @vitest-environment happy-dom
// G5b coach wrapper: no active link means no thread (MS-04 side); an active link renders its thread; load failure recovers.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CoachThread } from '../../src/messages/CoachThread';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const q = (data: any, fail = false) => { const c: any = { select: () => c, eq: () => c, order: () => c, limit: () => c, maybeSingle: () => c, then: (f: any) => Promise.resolve(fail ? { data: null, error: { message: 'x' } } : { data, error: null }).then(f) }; return c; };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('CoachThread', () => {
  it('not connected: says so and shows no composer', async () => {
    await act(async () => { root.render(<CoachThread academy="a" student="s" name="Fictional Ria" timezone="Asia/Kolkata" client={{ rpc: async () => ({}), from: () => q(null) } as any} />); }); await tick();
    expect(host.textContent).toContain("Fictional Ria's family is not connected yet."); expect(host.querySelector('[aria-label="Send message"]')).toBeNull();
  });
  it('connected: renders the thread for that link', async () => {
    const tables: string[] = []; await act(async () => { root.render(<CoachThread academy="a" student="s" name="Fictional Ria" timezone="Asia/Kolkata" client={{ rpc: async () => ({}), from: (t: string) => { tables.push(t); return q(t === 'parent_coach_links' ? { id: 'l1' } : t === 'family_messages' ? [] : null); } } as any} />); }); await tick();
    expect(host.textContent).toContain("Messages with Fictional Ria's family"); expect(tables).toContain('family_messages');
  });
  it('load failure shows Try again', async () => {
    await act(async () => { root.render(<CoachThread academy="a" student="s" name="Fictional Ria" timezone="Asia/Kolkata" client={{ rpc: async () => ({}), from: () => q(null, true) } as any} />); }); await tick();
    expect(host.textContent).toContain('Messages could not be loaded.'); expect(host.querySelector('[aria-label="Try again"]')).toBeTruthy();
  });
  it('MS-04 review fix: the latest link is used even when it has ended, and it is shown read-only', async () => {
    await act(async () => { root.render(<CoachThread academy="a" student="s" name="Fictional Ria" timezone="Asia/Kolkata" client={{ rpc: async () => ({}), from: (t: string) => q(t === 'parent_coach_links' ? { id: 'l1', active: false } : t === 'family_messages' ? [{ id: '1', sender: 'parent', body: 'Earlier note', created_at: '2026-11-30T10:30:00Z' }] : null) } as any} />); }); await tick();
    expect(host.textContent).toContain('Earlier note'); expect(host.textContent).toContain('This connection has ended.'); expect(host.querySelector('[aria-label="Send message"]')).toBeNull();
  });
});
