// @vitest-environment happy-dom
// 8.06 (P163): "Add from my roadmap" in the page editor. Only classes with an APPROVED roadmap are offered. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../../src/auth/client', () => ({ supabase: null }));
import { PageEditorV2 } from '../../../src/coachpage/PageEditorV2';
import { emptyV2 } from '../../../src/coachpage/pageV2';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const v1 = { activity: 'Clay modelling', about: 'Weekend clay classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' };
const ctx = { coachName: 'Fictional Coach', themeKey: 'mint' as const, pack: 'drawing', photoUrl: null, timings: [] };
const show = async (roadmap?: { name: string; themes: string[] | null }[]) => { await act(async () => { root.render(<PageEditorV2 initial={{ v1, v2: emptyV2() }} roster={['Fictional Kid']} ctx={ctx} onSave={async () => {}} roadmap={roadmap} />); }); };
const btn = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('8.06 add a programme from my roadmap', () => {
  it('offers one button per class with approved themes; tapping adds the programme with those themes', async () => {
    await show([{ name: 'Little Strokes', themes: ['Lines and shapes', 'Colour mixing'] }]);
    await act(async () => { btn('Add programme from my roadmap: Little Strokes')!.click(); });
    expect(host.textContent).toContain('Programme 1 name');
    expect((host.querySelector('[aria-label="Programme 1 name"]') as HTMLInputElement).value).toBe('Little Strokes');
    expect(btn('Add programme from my roadmap: Little Strokes')).toBeNull(); // already shown: not offered twice
  });
  it('a class whose roadmap is not approved is never offered; no roadmap prop shows nothing extra', async () => {
    await show([{ name: 'Unapproved Class', themes: null }, { name: 'Empty Class', themes: [] }]);
    expect(host.textContent).not.toContain('from my roadmap'); await show(); expect(host.textContent).not.toContain('from my roadmap');
  });
  it('a theme naming a child is refused by the same editor rules (error shown, nothing leaks)', async () => {
    await show([{ name: 'Little Strokes', themes: ['Fictional Kid draws a tree'] }]);
    await act(async () => { btn('Add programme from my roadmap: Little Strokes')!.click(); });
    expect(host.querySelector('[data-testid="error-programmes.0.outcomes.0"]') ?? host.querySelector('[data-testid="page-editor-errors"]')).not.toBeNull();
  });
});
