// @vitest-environment happy-dom
// QA-DEF-13486: "Building your space" for a coach with no class yet says so, and promises nothing about observations. Fictional data only.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/ui/v6/look', () => ({ useLook: () => ({ lib: { text: (k: string) => k }, c: {}, coach: { name: 'Ananya' } }) }));
vi.mock('../../src/ui/v6/kit', () => ({ Btn: () => null, T: ({ children }: React.PropsWithChildren) => <span>{children}</span> }));
vi.mock('../../src/ui/v6/parts', () => ({ Banner: () => null, Label: () => null }));
vi.mock('../../src/v6/shell/Frame', () => ({ FullScreen: ({ children }: React.PropsWithChildren) => <div>{children}</div> }));
import { BuildScreen } from '../../src/v6/week/BuildScreen';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('no class yet', () => {
  it('the line for classes says the academy adds them, and the observations line is left out', async () => {
    const host = document.createElement('div'), root = createRoot(host);
    await act(async () => { root.render(<BuildScreen jobs={{ week: async () => ({ classes: 0, sessions: 0, failed: 0, error: null }), plan: async () => true }} onReady={() => {}} onLater={() => {}} />); });
    expect(host.textContent).toContain('a_assigned.none-yet');
    expect(host.textContent).not.toContain('build.found-a-few-smart-observations-for-your-week');
    act(() => root.unmount());
  });
});
