// @vitest-environment happy-dom
// Parent-engagement lane (13.10): the "This month we explore" card in the Parent app, flag on. Fictional data only.
import React, { act } from 'react';
import { readFileSync } from 'node:fs';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ProgrammeSummaryCard } from '../../src/parent/ProgrammeSummaryCard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const st = (name: string) => ({ name, when: '', acts: [], signs: [] });
const ON = { env: 'on' }, OFF = { env: 'off' };

describe('ProgrammeSummaryCard (13.10)', () => {
  it('flag on: shows the class name and the approved themes in plain words, in the app only', async () => {
    await render(<ProgrammeSummaryCard flag={ON} batchName="Little Strokes" stages={[st('Lines and shapes'), st('Shading')]} />);
    expect(host.textContent).toContain('Little Strokes'); expect(host.textContent).toContain('This month we explore: Lines and shapes, Shading.');
    expect(host.querySelector('a[href*="wa.me"]')).toBeNull();
  });
  it('flag off: nothing (the V4 parent screen is unchanged)', async () => {
    await render(<ProgrammeSummaryCard flag={OFF} batchName="Little Strokes" stages={[st('Lines')]} />); expect(host.innerHTML).toBe('');
  });
  it('no approved themes: nothing is shown (no placeholder that could look like a promise)', async () => {
    await render(<ProgrammeSummaryCard flag={ON} batchName="Little Strokes" stages={[]} />); expect(host.innerHTML).toBe('');
  });
  it('a theme with contact details is not shown', async () => {
    await render(<ProgrammeSummaryCard flag={ON} batchName="Little Strokes" stages={[st('Lines'), st('Call 98765 43210')]} />);
    expect(host.textContent).toContain('This month we explore: Lines.'); expect(host.textContent).not.toContain('98765');
  });
  it('wiring: the Parent app renders the card from the approved parent paths, before the full path', () => {
    const src = readFileSync('src/parent/ParentApp.tsx', 'utf8');
    expect(src).toContain("import { ProgrammeSummaryCard } from './ProgrammeSummaryCard'");
    expect(src.indexOf('<ProgrammeSummaryCard')).toBeGreaterThan(-1);
    expect(src.indexOf('<ProgrammeSummaryCard')).toBeLessThan(src.indexOf("section('How your coach teaches')"));
  });
});
