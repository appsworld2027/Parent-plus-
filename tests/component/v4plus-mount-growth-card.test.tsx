// @vitest-environment happy-dom
// L13 (QA P145 HIGH on #492, follow-up): the built "Something to consider" card is not only in the feed but DRAWN on Today
// (it needs a CARD_VIEWS entry) and tapping it asks the app to open possibilities (→ Growth studio). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildContext, composeFeed, type ApprovedAction, type ContextInput } from '../../src/experience';
import { TodayFeed } from '../../src/experience/ui';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const input = (): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 12,
  behaviour: { opened: [], dismissed: [], ideas: [], daysUsed: 3 }, operational: [], page: 'draft',
});
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('"Something to consider" on Today', () => {
  it('is drawn once 3.10 holds, and tapping it asks for open:possibilities', async () => {
    const actions: ApprovedAction[] = [];
    const feed = composeFeed(buildContext(input()));
    expect(feed.sections.some(c => c.type === 'possibilities')).toBe(true);
    await act(async () => { root.render(<TodayFeed feed={feed} onAction={a => actions.push(a)} />); });
    const card = [...host.querySelectorAll('[role=button]')].find(b => (b.getAttribute('aria-label') ?? '').includes('Something to consider')) as HTMLElement | undefined;
    expect(card, 'the card is drawn').toBeTruthy();
    expect(host.textContent).toContain('Ideas to explore at your own pace'); // L12's teaser view (#473, D-V4P-L12-04)
    await act(async () => { card!.click(); });
    expect(actions).toContainEqual({ type: 'open:possibilities' });
  });
});
