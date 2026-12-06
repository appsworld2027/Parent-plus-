// @vitest-environment happy-dom
// S-39 copy on Today's "Announce to a batch" (G4 review finding 5, P97): one connected family reads "1 connected guardian".
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => ({ aud: [] as unknown[] }));
vi.mock('../../src/auth/client', () => {
  const q: any = { select: () => q, eq: () => q, is: () => q, order: () => q, limit: () => Promise.resolve({ data: [{ id: 'b1', name: 'Fictional Clay' }], error: null }) };
  return { supabase: { from: () => q, rpc: async (n: string) => n === 'announcement_audience' ? { data: fake.aud, error: null } : { data: null, error: null } } };
});
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => {} }));
import { CoachAnnounce } from '../../src/today/CoachAnnounce';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('CoachAnnounce guardian count', () => {
  it('1 connected family: "1 connected guardian", never "1 connected guardians"', async () => {
    fake.aud = [{ student_id: 'a', student_name: 'Fictional Ria', connected: true }, { student_id: 'b', student_name: 'Fictional Cal', connected: false }];
    await act(async () => { root.render(<CoachAnnounce academyId="ac" />); }); await tick();
    expect(host.textContent).toContain('1 connected guardian'); expect(host.textContent).not.toContain('1 connected guardians');
  });
  it('2 connected families: "2 connected guardians"', async () => {
    fake.aud = [{ student_id: 'a', student_name: 'Fictional Ria', connected: true }, { student_id: 'b', student_name: 'Fictional Cal', connected: true }];
    await act(async () => { root.render(<CoachAnnounce academyId="ac" />); }); await tick();
    expect(host.textContent).toContain('2 connected guardians');
  });
});
