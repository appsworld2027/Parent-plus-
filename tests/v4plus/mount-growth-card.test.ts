// L13 (QA P145 HIGH on #492): the Growth studio is reachable. The Today card "Something to consider" (3.10) is built
// (no longer BUILT_LATER): once 3.10's rule holds (3 days of use or 3+ different cards opened) it is in the feed, and its
// action is open:possibilities, which studioRouteFor sends to Growth (component test). QA P145 MEDIUM: never for an academy-employed coach (growth_scenarios is
// owner-only and the academy runs growth decisions). Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from './fixtures';

const input = (over: Partial<ContextInput> = {}, role: 'owner' | 'coach' = 'owner'): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches, role }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 12,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const possibilities = (i: ContextInput) => composeFeed(buildContext(i)).sections.find(c => c.type === 'possibilities');

describe('"Something to consider" opens Growth (3.10)', () => {
  it('after 3 days of use the card is in the feed and its action opens the Growth studio', () => {
    const c = possibilities(input({ behaviour: { opened: [], dismissed: [], ideas: [], daysUsed: 3 } }));
    expect(c?.title).toBe('Something to consider');
    // open:possibilities → Growth studio is pinned in tests/component/v4plus-mount-growth.test.tsx (studioRouteFor).
    expect(c!.action).toEqual({ type: 'open:possibilities' });
  });
  it('after 3 different cards were opened it shows too', () => {
    const opened = ['nextClass', 'tryThis', 'roadmap'].map(card => ({ card, at: '2026-12-13T10:00:00Z' }));
    expect(possibilities(input({ behaviour: { opened, dismissed: [], ideas: [] } as never }))?.type).toBe('possibilities');
  });
  it('a new coach (under 3 days, under 3 cards) does not see it', () => {
    expect(possibilities(input({ behaviour: { opened: [], dismissed: [], ideas: [], daysUsed: 2 } }))).toBeUndefined();
  });
  it('an academy-employed coach never sees it, even after 3 days', () => {
    expect(possibilities(input({ behaviour: { opened: [], dismissed: [], ideas: [], daysUsed: 5 } }, 'coach'))).toBeUndefined();
  });
});
