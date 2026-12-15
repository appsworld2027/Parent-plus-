// @vitest-environment happy-dom
// W3.5 asset studio "Made for you to share" (requirements 9.01–9.04, 9.07–9.10, 9.14, 16.05, 16.08). Compared with the
// V4+ prototype route 'assets' (tiles, "Update available" + "Regenerate all") and 'qr' ("Appears after you publish").
// Behind the personalisedSpace flag (default off). Reads only the published snapshot. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { V4_THEME } from '../../src/identity';
import { qrPng } from '../../src/creative';
import { AssetStudio, exportPng } from '../../src/creative/ui';
import { ORIGIN, publishedSnap } from '../v4plus/creative-fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

const mount = (el: React.ReactElement) => act(() => root.render(el));
const text = () => host.textContent ?? '';
const button = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (el: HTMLElement | null) => { expect(el).not.toBeNull(); await act(async () => { el!.click(); }); };

describe('AssetStudio (module 22 UI)', () => {
  it('renders nothing when the personalisedSpace flag is off (V4 unchanged)', () => {
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled={false} snapshot={publishedSnap()} theme={V4_THEME} />);
    expect(host.innerHTML).toBe('');
  });
  it('16.05 shows one tile per template plus the QR, each with a 44 px download button', () => {
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} />);
    expect(text()).toContain('Made for you to share');
    for (const l of ['Visiting card', 'WhatsApp picture', 'Group icon', 'Group welcome', 'Class announcement', 'WhatsApp Status', 'QR code']) {
      expect(text()).toContain(l);
      const b = button(`Download ${l}`);
      expect(b?.getAttribute('role')).toBe('button');
    }
    expect(host.querySelectorAll('svg[data-icon]').length).toBe(7); // six images + QR; the PDFs have no inline preview
    expect(text()).toContain('A personal WhatsApp account is enough.');
  });
  it('9.09 before publish: no assets and no QR, the prototype empty state with a publish action', async () => {
    const onPublish = vi.fn();
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ status: 'draft' })} theme={V4_THEME} onPublish={onPublish} />);
    expect(text()).toContain('Appears after you publish');
    expect(text()).toContain('A QR always points to your live page.');
    expect(host.querySelectorAll('svg[data-icon]').length).toBe(0);
    await press(button('Publish my page'));
    expect(onPublish).toHaveBeenCalledTimes(1);
  });
  it('9.14 / 16.08 after a profile edit the studio shows "Update available"; Regenerate all refreshes and clears it', async () => {
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ version: 3 })} theme={V4_THEME} />);
    expect(text()).not.toContain('Update available');
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ version: 4 })} theme={V4_THEME} />);
    expect(text()).toContain('Update available');
    expect(text()).toContain('Images you already shared will not change; your page link always shows the latest.');
    await press(button('Regenerate all'));
    expect(text()).not.toContain('Update available');
  });
  it('a public field that fails the guard shows a fix message instead of any asset (fail closed)', () => {
    mount(<AssetStudio pageOrigin={ORIGIN} enabled snapshot={publishedSnap({ about: 'Riya joined last week' })} theme={V4_THEME} learnerTokens={['Riya']} />);
    expect(text()).toContain('Your page needs a change before images can be made');
    expect(host.querySelectorAll('svg[data-icon]').length).toBe(0);
  });
  it('16.06 download hands a PNG to onDownload with a clear file name', async () => {
    const onDownload = vi.fn();
    const exporter = vi.fn(async () => ({ ok: true as const, blob: new Blob(['png'], { type: 'image/png' }) }));
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} exporter={exporter} onDownload={onDownload} />);
    await press(button('Download Visiting card'));
    expect(exporter).toHaveBeenCalledWith(expect.stringContaining('data-kind="card"'), { w: 1050, h: 600 });
    expect(onDownload).toHaveBeenCalledWith({ name: 'visiting-card.png', blob: expect.any(Blob) });
  });
  it('9.09 the QR downloads as a PNG made on the device (no exporter needed)', async () => {
    const onDownload = vi.fn();
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} onDownload={onDownload} />);
    await press(button('Download QR code'));
    const file = onDownload.mock.calls[0][0] as { name: string; blob: Blob };
    expect(file.name).toBe('qr-code.png');
    expect(file.blob.type).toBe('image/png');
  });
  it('when the device cannot export, the coach sees a plain message (no silent failure)', async () => {
    const exporter = vi.fn(async () => ({ ok: false as const, reason: 'unsupported' as const }));
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} exporter={exporter} onDownload={vi.fn()} />);
    await press(button('Download WhatsApp picture'));
    expect(text()).toContain('Download is not available on this device yet.');
  });
  it('16.06 exportPng fails closed with a reason (never throws) where the device has no canvas', async () => {
    await expect(exportPng('<svg xmlns="http://www.w3.org/2000/svg"/>', { w: 10, h: 10 })).resolves.toMatchObject({ ok: false });
  });
  it('9.05 / 9.06 brochure and welcome kit tiles download PDFs made on the device', async () => {
    const onDownload = vi.fn();
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ roadmapThemes: ['Shading'] })} theme={V4_THEME} onDownload={onDownload} />);
    expect(text()).toContain('Programme brochure');
    expect(text()).toContain('Parent welcome kit');
    await press(button('Download Programme brochure'));
    await press(button('Download Parent welcome kit'));
    const names = onDownload.mock.calls.map(c => (c[0] as { name: string; blob: Blob }).name);
    expect(names).toEqual(['programme-brochure.pdf', 'parent-welcome-kit.pdf']);
    expect((onDownload.mock.calls[0][0] as { blob: Blob }).blob.type).toBe('application/pdf');
  });
  it('9.05 brochure headline and intro are editable before export, and an unsafe edit is refused on its field', async () => {
    const onDownload = vi.fn();
    mount(<AssetStudio pageOrigin={ORIGIN} enabled snapshot={publishedSnap()} theme={V4_THEME} learnerTokens={['Riya']} onDownload={onDownload} />);
    const intro = host.querySelector('[aria-label="Brochure introduction"]') as HTMLTextAreaElement;
    expect(host.querySelector('[aria-label="Brochure headline"]')).not.toBeNull();
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(intro), 'value')!.set!;
      setter.call(intro, 'Riya won a prize'); intro.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await press(button('Download Programme brochure'));
    expect(onDownload).not.toHaveBeenCalled();
    expect(text()).toContain('This text names a child or shows contact details. Change it to download.');
  });
  it('9.10 the QR tile offers Plain and Branded styles (chips with aria-pressed)', async () => {
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} />);
    expect(button('QR style Branded')?.getAttribute('aria-pressed')).toBe('true');
    await press(button('QR style Plain'));
    expect(button('QR style Plain')?.getAttribute('aria-pressed')).toBe('true');
    expect(button('QR style Branded')?.getAttribute('aria-pressed')).toBe('false');
  });
  it('QA #463 M3: after a republish the old images are gone (no preview, no download) until Regenerate all', async () => {
    const onDownload = vi.fn();
    const exporter = vi.fn(async () => ({ ok: true as const, blob: new Blob(['png'], { type: 'image/png' }) }));
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ version: 3, area: 'Old Area Name' })} theme={V4_THEME} exporter={exporter} onDownload={onDownload} />);
    expect(button('Download Visiting card')).not.toBeNull();
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ version: 4, area: 'Koramangala, Bengaluru' })} theme={V4_THEME} exporter={exporter} onDownload={onDownload} />);
    expect(text()).toContain('Update available');
    expect(button('Download Visiting card')).toBeNull();
    expect(host.querySelectorAll('svg[data-icon]').length).toBe(1); // only the QR, which always reads the live page
    await press(button('Regenerate all'));
    await press(button('Download Visiting card'));
    const svg = (exporter.mock.calls[0] as unknown as [string])[0];
    expect(svg).toContain('Koramangala, Bengaluru');
    expect(svg).not.toContain('Old Area Name');
  });
  it('QA #463 M2: a snapshot whose link is not the page address shows a fix message and no QR or images', () => {
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ url: 'https://evil.example/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e' })} theme={V4_THEME} />);
    expect(text()).toContain('Your page link could not be checked');
    expect(host.querySelectorAll('svg[data-icon]').length).toBe(0);
  });
  it('QA #467: the QR download uses the style chosen on the chips', async () => {
    const onDownload = vi.fn();
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap()} theme={V4_THEME} onDownload={onDownload} />);
    await press(button('QR style Plain'));
    await press(button('Download QR code'));
    const blob = (onDownload.mock.calls[0][0] as { blob: Blob }).blob;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([...bytes]).toEqual([...qrPng(publishedSnap().url, 'plain', V4_THEME, 8)]);
    expect([...bytes]).not.toEqual([...qrPng(publishedSnap().url, 'branded', V4_THEME, 8)]);
  });
  it('D-V4P-13: a photo without the no-children confirmation stops the studio with a plain message', () => {
    const photo = { bytes: new Uint8Array([0xff, 0xd8, 0xff]), mime: 'image/jpeg' as const, ext: 'jpg' as const, width: 1, height: 1, displayWidth: 1, displayHeight: 1, orientation: 1, noChildren: false };
    mount(<AssetStudio pageOrigin={ORIGIN} learnerTokens={[]} enabled snapshot={publishedSnap({ photo })} theme={V4_THEME} />);
    expect(text()).toContain('Confirm there are no children in your photo, or remove it, to make your images.');
    expect(host.querySelectorAll('svg[data-icon]').length).toBe(0);
  });
});
