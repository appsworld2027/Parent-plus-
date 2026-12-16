// @vitest-environment happy-dom
// 1.09 wiring: persona.language reaches the images the coach downloads (AssetStudio prop, AssetHost data.language). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const exportSpy = vi.hoisted(() => vi.fn(async () => ({ ok: true as const, blob: new Blob(['png'], { type: 'image/png' }) })));
vi.mock('../../src/creative/ui', async (orig) => ({ ...(await orig<typeof import('../../src/creative/ui')>()), exportPng: exportSpy, saveFile: vi.fn() }));
import { V4_THEME } from '../../src/identity';
import { AssetStudio } from '../../src/creative/ui';
import { AssetHost, SpaceFlagProvider } from '../../src/space/mount';
import { ORIGIN, publishedSnap } from '../v4plus/creative-fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const DEV = /[ऀ-ॿ]/;
let host: HTMLDivElement, root: Root;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const button = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const exporterOk = () => vi.fn(async () => ({ ok: true as const, blob: new Blob(['png'], { type: 'image/png' }) }));
const downloadedSvg = async (exporter: ReturnType<typeof exporterOk>) => {
  await act(async () => { button('Download WhatsApp Status')!.click(); }); await tick();
  return (exporter.mock.calls[0] as unknown as [string])[0];
};

describe('1.09 AssetStudio language', () => {
  it('Hindi: the downloaded Status image carries Devanagari fixed text and the coach name', async () => {
    const exporter = exporterOk();
    act(() => root.render(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} language="hi" exporter={exporter} onDownload={vi.fn()} />));
    const svg = await downloadedSvg(exporter);
    expect(svg).toMatch(DEV); expect(svg).toContain('Ananya Rao'); expect(svg).not.toContain('Scan to see the page');
  });
  it('no language: English, unchanged', async () => {
    const exporter = exporterOk();
    act(() => root.render(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} exporter={exporter} onDownload={vi.fn()} />));
    const svg = await downloadedSvg(exporter);
    expect(svg).toContain('Scan to see the page'); expect(svg).not.toMatch(DEV);
  });
});

describe('1.09 AssetHost passes the loaded language to the studio', () => {
  const flagClient = { from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: { space: true } }, error: null }); return b; }, rpc: async () => ({ data: null, error: null }) };
  const exported = async (language?: 'hi') => {
    exportSpy.mockClear();
    await act(async () => { root.render(<SpaceFlagProvider client={flagClient} userId="coach-a"><AssetHost role="owner" pageOrigin={ORIGIN} onPublish={vi.fn()} load={async () => ({ snapshot: publishedSnap(), learnerTokens: [], theme: V4_THEME, language })} /></SpaceFlagProvider>); }); await tick();
    await act(async () => { button('Download WhatsApp Status')!.click(); }); await tick();
    return (exportSpy.mock.calls[0] as unknown as [string])[0];
  };
  it('data.language hi reaches the image the host exports', async () => { expect(await exported('hi')).toMatch(DEV); });
  it('no data.language stays English', async () => { expect(await exported()).not.toMatch(DEV); });
});
