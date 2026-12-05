// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PortfolioCard } from '../../src/class-media/PortfolioCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const item = (id: string, kind: 'photo' | 'video', at: string) => ({ id, session_id: 's', subject_ids: ['k'], kind, object_path: `p/${id}`, content_type: 'x', byte_size: 1, state: 'ready' as const, created_at: at });
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('PortfolioCard', () => {
  it('PC-01 empty state says nothing is shared yet', async () => { await act(async () => { root.render(<PortfolioCard name="Fictional Ria" items={[]} resolve={async () => ({})} />); }); await tick(); expect(host.textContent).toContain('Nothing approved for Fictional Ria yet'); });
  it('PC-02 lists approved items with a label, clips marked as clips', async () => {
    await act(async () => { root.render(<PortfolioCard name="Fictional Ria" items={[item('a', 'photo', '2026-12-01T10:00:00Z'), item('b', 'video', '2026-12-02T10:00:00Z')]} resolve={async () => ({ a: 'https://x/a', b: 'https://x/b' })} />); }); await tick();
    expect(host.textContent).toContain('Photo'); expect(host.textContent).toContain('Reading clip (up to 30 seconds)'); expect(host.querySelectorAll('[data-item]').length).toBe(2);
  });
  it('PC-03 a failed link request shows an error and no broken items', async () => {
    await act(async () => { root.render(<PortfolioCard name="Fictional Ria" items={[item('a', 'photo', '2026-12-01T10:00:00Z')]} resolve={async () => { throw new Error('x'); }} />); }); await tick();
    expect(host.textContent).toContain('could not be opened'); expect(host.querySelectorAll('[data-item]').length).toBe(0);
  });
});
