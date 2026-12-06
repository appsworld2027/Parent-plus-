// @vitest-environment happy-dom
// S-39 copy (G4 review finding 5, P97): the recipient count reads "1 connected guardian" for one, "<n> connected guardians" otherwise.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { AnnounceSendCard } from '../../src/messages/AnnounceSendCard';
import { connectedGuardians } from '../../src/messages/announcementService';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const child = (id: string, connected: boolean) => ({ student_id: id, student_name: `Fictional ${id}`, connected });
const mount = async (aud: unknown[]) => { await act(async () => { root.render(<AnnounceSendCard batch="b1" client={{ rpc: async (n: string) => n === 'announcement_audience' ? { data: aud, error: null } : { data: null, error: null } } as any} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-39 connected guardian count', () => {
  it('the copy helper uses the singular for exactly one', () => {
    expect(connectedGuardians(0)).toBe('0 connected guardians');
    expect(connectedGuardians(1)).toBe('1 connected guardian');
    expect(connectedGuardians(2)).toBe('2 connected guardians');
  });
  it('the batch announcement card says "1 connected guardian" for one connected family', async () => {
    await mount([child('a', true), child('b', false)]);
    expect(host.textContent).toContain('1 connected guardian'); expect(host.textContent).not.toContain('1 connected guardians');
  });
  it('and "2 connected guardians" for two', async () => {
    await mount([child('a', true), child('b', true)]); expect(host.textContent).toContain('2 connected guardians');
  });
});
