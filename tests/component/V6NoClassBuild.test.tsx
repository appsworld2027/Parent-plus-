// @vitest-environment happy-dom
// QA-DEF-13486: "Building your space" for a coach with no class yet says so, and promises nothing about observations. Fictional data only.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/ui/v6/look', () => ({ useLook: () => ({ lib: { text: (k: string) => k }, c: {}, coach: { name: 'Ananya' } }) }));
vi.mock('../../src/ui/v6/kit', () => ({ Btn: () => null, T: ({ children }: React.PropsWithChildren) => <span>{children}</span> }));
vi.mock('../../src/ui/v6/parts', () => ({ Banner: ({ children }: React.PropsWithChildren) => <p>{children}</p>, MessageCard: () => null, LaterLink: () => null, Label: () => null }));
vi.mock('../../src/v6/shell/Frame', () => ({ Page: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { BuildScreen } from '../../src/v6/week/BuildScreen';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('no class yet', () => {
  it('the line for classes says the academy adds them, and the observations line is left out', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    await act(async () => { root.render(<BuildScreen jobs={{ week: async () => ({ classes: 0, sessions: 0, failed: 0, error: null }), plan: async () => true }} onReady={() => {}} onLater={() => {}} />); });
    expect(host.textContent).toContain('a_assigned.none-yet');
    expect(host.textContent).not.toContain('build.found-a-few-smart-observations-for-your-week'); expect(host.textContent).not.toContain('build.prepared-your-plan'); // there is no next class (QA-DEF-13548)
    act(() => root.unmount());
  });
  const drawn = async (over: object) => { const host = document.createElement('div'), root = createRoot(host); await act(async () => { root.render(<BuildScreen jobs={{ page: async () => 1, week: async () => ({ classes: 0, sessions: 0, failed: 0, error: null, ...over }), plan: async () => true }} onReady={() => {}} onLater={() => {}} />); }); await act(async () => { await new Promise(ok => setTimeout(ok, 2300)); }); const lit = [...host.querySelectorAll('[data-testid^=v6-tick]')].map(e => e.getAttribute('aria-busy') === 'false'), text = host.textContent!; act(() => root.unmount()); return { lit, text }; };
  it('holidays on every date of the only class: nothing is said to be created or planned, and why (QA-DEF-14992)', async () => { const r = await drawn({ holiday: [{ day: 'Mon', start: '16:00', end: '17:00', name: 'Art' }] }); expect(r.text).toContain('build.all-holidays'); expect(r.text).not.toContain('build.created'); expect(r.lit).toEqual([true, false, false, false]); });
  it('of one of two classes: the other is counted, and why it is one', async () => { const r = await drawn({ classes: 1, sessions: 1, holiday: [{ day: 'Mon', start: '16:00', end: '17:00', name: 'Art' }] }); expect(r.text).toContain('build.all-holidays'); expect(r.text).toContain('build.created-one-session'); expect(r.lit).toEqual([true, true, true, true]); });
});
