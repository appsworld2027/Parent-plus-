// @vitest-environment happy-dom
// QA P209 on #587: Today now loads a coach's non-first-paint packs after paint, so FeedbackStudioMount must not read a later-subject
// pack synchronously (getPack falls back to the general pack until loadPack finishes). It waits for the batch's own pack.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const hoisted = vi.hoisted(() => { (globalThis as any).__DEV__ = false; process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; return { seen: [] as string[] }; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'u1' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/observations/FeedbackStudio', () => ({ FeedbackStudio: ({ pack }: { pack: { code: string } }) => { hoisted.seen.push(pack.code); return <div>studio:{pack.code}</div>; } }));
vi.mock('../../src/observations/approvedPlan', () => ({ loadApprovedPlanForBatch: async () => null }));
import { FeedbackStudioMount } from '../../src/observations/FeedbackStudioMount';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 20; i++) await act(async () => { await new Promise(r => setTimeout(r, 5)); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); hoisted.seen.length = 0; });
afterEach(async () => { await act(async () => { root.unmount(); }); });

const context = { batches: [{ id: 'k1', name: 'Karate Kids', room: '', monthly_fee_paise: 0, archived_at: null }], students: [], enrolments: [], sessions: [] };
describe('FeedbackStudioMount with a later-subject batch', () => {
  it('never shows the general pack for a karate batch: it waits for the karate pack, then shows it', async () => {
    await act(async () => { root.render(<FeedbackStudioMount academy={{ id: 'a', timezone: 'Asia/Kolkata' }} context={context as never} onSaved={() => {}} />); });
    await tick();
    expect(hoisted.seen).not.toContain('general');
    expect(host.textContent).toContain('studio:martial_arts');
  });
});
