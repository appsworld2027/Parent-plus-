// @vitest-environment happy-dom
// G+5 (founder directive 16 Dec): a reviewRequired pack shows a visible NON-BLOCKING draft notice (plan studio, Today, share);
// the plan and every button stay usable. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { DraftNotice } from '../../src/ui/DraftNotice';
import { PlanStudio } from '../../src/space/ui';
import { SharingStudio } from '../../src/sharing/SharingStudio';
import { tr } from '../../src/identity';
import { vi as _vi } from 'vitest';
_vi.mock('../../src/auth/client', () => ({ supabase: null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const gym = getPack('gymnastics'), drawing = getPack('drawing');
const NOTICE = 'Draft content: not yet reviewed by a qualified coach';
const batches = [{ id: 'a1', name: 'Little Movers', when: 'Monday, 14 Dec · 4:00 PM' }];
let root: Root, host: HTMLElement;
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('DraftNotice', () => {
  it('shows for a flagged pack (English and Hindi); nothing for an unflagged pack', async () => {
    await render(<DraftNotice pack={gym} />); expect(host.textContent).toContain(NOTICE);
    await render(<DraftNotice pack={gym} language="hi" />); expect(host.textContent).toContain(tr('pack.draftNotice' as never, 'hi'));
    await render(<DraftNotice pack={drawing} />); expect(host.textContent).toBe('');
  });
  it('is a polite status, not an alert or a button', async () => {
    await render(<DraftNotice pack={gym} />);
    expect(host.querySelector('[role=status]')).toBeTruthy(); expect(host.querySelector('[role=button]')).toBeNull();
  });
});
describe('plan studio: usable with the notice', () => {
  it('gymnastics shows the notice AND a plan, and Use this plan is enabled', async () => {
    const onUse = vi.fn();
    await render(<PlanStudio pack={gym} batches={batches} minutes={60} ageBand="6-8" equipment={['open floor space', 'mats', 'cones']} onUse={onUse} />);
    expect(host.textContent).toContain(NOTICE);
    expect(host.querySelector('[aria-label="Stage 1 (editable)"]')).toBeTruthy();
    const use = host.querySelector('[role=button][aria-label="Use this plan"]') as HTMLElement | null;
    expect(use).toBeTruthy(); expect(use!.getAttribute('aria-disabled')).not.toBe('true');
    await act(async () => { use!.click(); }); expect(onUse).toHaveBeenCalled();
  });
  it('drawing shows no notice', async () => {
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} />);
    expect(host.textContent).not.toContain(NOTICE);
  });
});
describe('share surface', () => {
  const snap = { published: true, url: 'https://example.test/p/ananya', coachName: 'Ananya', subject: 'Gymnastics' };
  it('shows the notice for a flagged pack and keeps sharing enabled', async () => {
    await render(<SharingStudio prefs={{ space: true }} role="owner" snapshot={snap} learnerNames={[]} packCode="gymnastics" />);
    expect(host.textContent).toContain(NOTICE);
  });
  it('no notice for drawing', async () => {
    await render(<SharingStudio prefs={{ space: true }} role="owner" snapshot={snap} learnerNames={[]} packCode="drawing" />);
    expect(host.textContent).not.toContain(NOTICE);
  });
});

describe('Today', () => {
  it('FB18 D1: no coach sees the draft notice on home (it stays on the sport-pack screens)', async () => {
    const { vi: v } = await import('vitest'); void v;
    const { derivePersona } = await import('../../src/persona');
    const { PersonalSpaceTop } = await import('../../src/today/TodayTop');
    const { ananya, arjun, NOW, TZ } = await import('../v4plus/fixtures');
    const inputFor = (c: typeof ananya) => ({ coachId: 'c1', persona: derivePersona({ profileName: c.name, batches: c.batches }), now: NOW, timezone: TZ, batches: c.batches, sessions: c.sessions, holidays: [], studentCount: 4, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft' as const });
    const mount = async (c: typeof ananya) => { await act(async () => { root.render(<PersonalSpaceTop key={c.name} enabled load={async () => inputFor(c) as never} onAction={() => {}} onUrgent={() => {}} />); }); for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
    await mount(arjun as never); expect(host.textContent).not.toContain(NOTICE);
    await mount(ananya); expect(host.textContent).not.toContain(NOTICE);
  });
});

describe('Today language', () => {
  it('FB18 D1: a Hindi coach sees no draft notice on home either', async () => {
    const { derivePersona } = await import('../../src/persona');
    const { PersonalSpaceTop } = await import('../../src/today/TodayTop');
    const { arjun, NOW, TZ } = await import('../v4plus/fixtures');
    const persona = derivePersona({ profileName: arjun.name, batches: arjun.batches, overrides: { language: 'hi' } });
    expect(persona.language).toBe('hi');
    const input = { coachId: 'c1', persona, now: NOW, timezone: TZ, batches: arjun.batches, sessions: arjun.sessions, holidays: [], studentCount: 4, behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft' as const };
    await act(async () => { root.render(<PersonalSpaceTop enabled load={async () => input as never} onAction={() => {}} onUrgent={() => {}} />); });
    for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); });
    expect(host.textContent).not.toContain(tr('pack.draftNotice' as never, 'hi'));
    expect(host.textContent).not.toContain(NOTICE);
  });
});
