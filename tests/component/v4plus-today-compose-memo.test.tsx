// @vitest-environment happy-dom
// Lane P204 (perf): Today must not recompose the feed on a re-render that changes nothing the feed depends on.
// Found by profiling the production web build at 4x CPU: PersonalSpaceLive called composeFeed(buildContext(...)) in its render body,
// so every setState (a "could not save" note, a retry banner) re-ran the whole engine. Fix: memoise on (input, behaviour).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/experience', async importOriginal => { const m = await importOriginal<typeof import('../../src/experience')>(); return { ...m, composeFeed: vi.fn(m.composeFeed) }; });
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { PersonalSpaceTop } from '../../src/today/TodayTop';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const input = (): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft',
});
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.mocked(composeFeed).mockClear(); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('PersonalSpaceTop leaves User Timing marks for browser perf runs', () => {
  it('marks the load start and the data-ready moment, in that order', async () => {
    performance.clearMarks();
    await act(async () => { root.render(<PersonalSpaceTop enabled load={async () => input()} onAction={() => {}} onUrgent={() => {}} />); });
    await tick();
    const names = performance.getEntriesByType('mark').map(m => m.name).filter(n => n.startsWith('v4plus:today'));
    expect(names).toEqual(['v4plus:today-load-start', 'v4plus:today-data-ready']);
  });
});

describe('PersonalSpaceTop does not recompose on an unrelated re-render', () => {
  it('a failed save (shows the "Could not save" note) re-renders without calling composeFeed again', async () => {
    const dismiss = vi.fn(async () => false);
    await act(async () => { root.render(<PersonalSpaceTop enabled load={async () => input()} onAction={() => {}} onUrgent={() => {}} persist={{ dismiss }} />); });
    await tick();
    const before = vi.mocked(composeFeed).mock.calls.length;
    expect(before).toBeGreaterThan(0);
    const idea = composeFeed(buildContext(input())).sections.find(c => c.type === 'tryThis')!.title;
    vi.mocked(composeFeed).mockClear();
    await act(async () => { (host.querySelector(`[aria-label="Not now: ${idea}"]`) as HTMLElement).click(); }); await tick();
    expect(dismiss).toHaveBeenCalled();
    expect(host.textContent).toContain('Could not save. The card stays for now.'); // the re-render really happened
    expect(vi.mocked(composeFeed)).not.toHaveBeenCalled();
  });
});
