// @vitest-environment happy-dom
// FB18-E (B2): the shell wires "Update student and batch profile" and the coach name into the Speak screen.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const seen: any[] = [];
vi.mock('../../src/voice/SpeakScreen', () => ({ SpeakScreen: (p: any) => { seen.push(p); return null; } }));
import { SpeakLauncher } from '../../src/menu/SpeakLauncher';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
describe('FB18-E SpeakLauncher wiring', () => {
  it('W-01 the update-profile handler, coach and academy names reach the screen', async () => {
    const open = vi.fn(); const host = document.createElement('div'); document.body.appendChild(host); const root = createRoot(host);
    const ctx = { batches: [{ id: 'b1', name: 'Gymnastics batch', archived_at: null }], students: [], enrolments: [], sessions: [] } as any;
    await act(async () => { root.render(<SpeakLauncher academy="ac" timezone="Asia/Kolkata" online onClose={() => {}} onOpenProfile={open} coachName="Tripti Fiction" academyName="Fiction Academy"
      deps={{ loadContext: async () => ctx, loadLinked: async () => new Set<string>(), upload: async () => ({ voiceNoteId: 'n' }), makeDraft: async () => ({}) as any }} />); });
    for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); });
    const p = seen.at(-1); expect(p.coachName).toBe('Tripti Fiction'); expect(p.academyName).toBe('Fiction Academy');
    p.onUpdateProfile(); expect(open).toHaveBeenCalledTimes(1);
    await act(async () => { root.unmount(); });
  });
});
