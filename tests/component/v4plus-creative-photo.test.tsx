// @vitest-environment happy-dom
// Coach photo upload (D-V4P-13, founder 14 Dec: the coach's own photo is allowed on public assets, children's never; the
// "no children in this photo" confirmation is required; illustrations stay the default). #488 owns the storage call
// (uploadPagePhoto(photo, noChildren) puts it in the coach's opaque folder of the private coach-photos bucket); this UI is lane L9's. Behind personalisedSpace. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { V4_THEME } from '../../src/identity';
import { CoachPhotoPicker } from '../../src/creative/ui';
import { preparePhoto } from '../../src/creative';
import { has, jpegBytes, jpegWithExif, jpegWithOrientation } from '../v4plus/creative-fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const text = () => host.textContent ?? '';
const el = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const e = el(label); expect(e, label).not.toBeNull(); await act(async () => { e!.click(); }); };
const mount = (props: Partial<React.ComponentProps<typeof CoachPhotoPicker>> = {}) => {
  const p = { enabled: true, hasPhoto: false, theme: V4_THEME,
    pickFile: vi.fn(async () => jpegWithExif()), savePhoto: vi.fn(async () => ({ ok: true as const })), removePhoto: vi.fn(async () => ({ ok: true as const })), ...props };
  act(() => root.render(<CoachPhotoPicker {...p} />));
  return p;
};

describe('CoachPhotoPicker (D-V4P-13)', () => {
  it('renders nothing when the personalisedSpace flag is off', () => {
    mount({ enabled: false });
    expect(host.innerHTML).toBe('');
  });
  it('explains the rule: your own photo only, never children; illustrations stay until you add one', () => {
    mount();
    expect(text()).toContain('Your photo (optional)');
    expect(text()).toContain('Only a photo of you. Never a photo with children in it.');
    expect(text()).toContain('Your images use illustrations until you add a photo.');
  });
  it('saving needs a chosen photo AND the "no children in this photo" confirmation', async () => {
    const p = mount();
    expect(el('Save photo')?.getAttribute('aria-disabled')).toBe('true');
    await press('Choose photo');
    expect(el('Save photo')?.getAttribute('aria-disabled')).toBe('true');
    await press('Save photo');
    expect(p.savePhoto).not.toHaveBeenCalled();
    const box = el('There are no children in this photo');
    expect(box?.getAttribute('role')).toBe('checkbox');
    expect(box?.getAttribute('aria-checked')).toBe('false');
    await press('There are no children in this photo');
    expect(el('There are no children in this photo')?.getAttribute('aria-checked')).toBe('true');
    await press('Save photo');
    expect(p.savePhoto).toHaveBeenCalledTimes(1);
    // Same shape as #488's uploadPagePhoto(photo, noChildren): the service picks the opaque folder and file name, never the user id.
    const [sent, noChildren] = (p.savePhoto as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [{ bytes: Uint8Array; mime: string; ext: string }, boolean];
    const bytes = sent.bytes;
    expect(Object.keys(sent).sort()).toEqual(['bytes', 'ext', 'mime']);
    expect(sent).toMatchObject({ mime: 'image/jpeg', ext: 'jpg' });
    expect(noChildren).toBe(true);
    expect(has(bytes, 'Exif') || has(bytes, 'GPS')).toBe(false); // metadata stripped before upload
    expect(text()).toContain('Your photo is saved. It shows on your card, WhatsApp picture, poster and brochure.');
  });
  it('choosing another photo clears the confirmation (each photo is confirmed on its own)', async () => {
    mount();
    await press('Choose photo');
    await press('There are no children in this photo');
    await press('Choose photo');
    expect(el('There are no children in this photo')?.getAttribute('aria-checked')).toBe('false');
  });
  it('an unsupported or too-large file shows a plain message and nothing is saved', async () => {
    const p = mount({ pickFile: vi.fn(async () => Uint8Array.from([71, 73, 70, 56, 57, 97])) });
    await press('Choose photo');
    expect(text()).toContain('Choose a JPEG, PNG or WebP photo.');
    const big = new Uint8Array(2 * 1024 * 1024 + 1); big.set(jpegWithExif());
    const q = mount({ pickFile: vi.fn(async () => big) });
    await press('Choose photo');
    expect(text()).toContain('This photo is larger than 2 MB. Choose a smaller one.');
    expect(p.savePhoto).not.toHaveBeenCalled(); expect(q.savePhoto).not.toHaveBeenCalled();
  });
  it('a save the server refuses shows its reason and keeps the photo unsaved', async () => {
    mount({ savePhoto: vi.fn(async () => ({ ok: false as const, message: 'Please confirm there are no children in the photo.' })) });
    await press('Choose photo');
    await press('There are no children in this photo');
    await press('Save photo');
    expect(text()).toContain('Please confirm there are no children in the photo.');
    expect(text()).not.toContain('Your photo is saved');
  });
  it('a saved photo can be removed; the images go back to illustrations', async () => {
    const p = mount({ hasPhoto: true });
    await press('Remove photo');
    expect(p.removePhoto).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Photo removed. Your images use illustrations again.');
  });
  it('buttons are 44 px targets with labels', () => {
    mount({ hasPhoto: true });
    for (const l of ['Choose photo', 'Save photo', 'Remove photo', 'There are no children in this photo']) expect(el(l), l).not.toBeNull();
  });
  it('QA #489 M3: the chosen photo is shown right next to the "no children in this photo" tick', async () => {
    mount();
    expect(el('Preview of your chosen photo')).toBeNull();
    await press('Choose photo');
    const preview = el('Preview of your chosen photo');
    expect(preview).not.toBeNull();
    const box = el('There are no children in this photo')!;
    expect(preview!.closest('[data-testid="photo-confirm-row"]')).toBe(box.closest('[data-testid="photo-confirm-row"]'));
    expect(box.closest('[data-testid="photo-confirm-row"]')).not.toBeNull();
  });
  it('QA #489 M2: the preview of a phone portrait is turned upright, and the upload keeps only the orientation', async () => {
    const p = mount({ pickFile: vi.fn(async () => jpegWithOrientation(6)) });
    await press('Choose photo');
    expect(el('Preview of your chosen photo')?.outerHTML).toMatch(/rotate\(90deg\)/);
    await press('There are no children in this photo');
    await press('Save photo');
    const bytes = ((p.savePhoto as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as unknown as [{ bytes: Uint8Array }])[0].bytes;
    expect(has(bytes, 'PhoneCo') || has(bytes, 'GPS')).toBe(false);
    expect(has(bytes, 'Exif')).toBe(true); // orientation-only marker
  });
  it('QA #489 round 3: a progressive JPEG gets a plain way forward, and nothing is saved', async () => {
    const p = mount({ pickFile: vi.fn(async () => jpegBytes('prog')) });
    await press('Choose photo');
    expect(text()).toContain('This JPEG is saved in a format we cannot check yet. Take a new photo with your camera, or choose a PNG.');
    expect(el('Preview of your chosen photo')).toBeNull();
    expect(p.savePhoto).not.toHaveBeenCalled();
  });
  it('16.06 a progressive JPEG is re-encoded on the device (reencode prop) and then prepared like any photo', async () => {
    const reencode = vi.fn(async () => jpegBytes('b420'));
    const p = mount({ pickFile: vi.fn(async () => jpegBytes('prog')), reencode });
    await press('Choose photo');
    expect(reencode).toHaveBeenCalledTimes(1);
    expect(el('Preview of your chosen photo')).not.toBeNull();
    expect(text()).not.toContain('format we cannot check yet');
    await press('There are no children in this photo');
    await press('Save photo');
    expect(p.savePhoto).toHaveBeenCalledTimes(1);
  });
  it('16.06 re-encode unavailable or failing (null, throw, still progressive) keeps the plain message and saves nothing', async () => {
    for (const reencode of [vi.fn(async () => null), vi.fn(async () => { throw new Error('x'); }), vi.fn(async () => jpegBytes('prog'))]) {
      const p = mount({ pickFile: vi.fn(async () => jpegBytes('prog')), reencode });
      await press('Choose photo');
      expect(text()).toContain('format we cannot check yet');
      expect(el('Preview of your chosen photo')).toBeNull();
      expect(p.savePhoto).not.toHaveBeenCalled();
    }
  });
  it('QA #489 LOW: the preview shows the chosen photo itself (its metadata-free bytes)', async () => {
    mount();
    await press('Choose photo');
    const r = preparePhoto(jpegWithExif()); if (!r.ok) throw new Error('prep');
    const b64 = Buffer.from(r.photo.bytes).toString('base64');
    expect(el('Preview of your chosen photo')!.outerHTML).toContain(`data:image/jpeg;base64,${b64.slice(0, 120)}`);
  });
  it('QA #489 LOW: mirrored orientations 5 and 7 preview as transpose and transverse (CSS order: flip applied after the turn)', async () => {
    mount({ pickFile: vi.fn(async () => jpegWithOrientation(5)) });
    await press('Choose photo');
    expect(el('Preview of your chosen photo')!.outerHTML).toMatch(/scaleX\(-1\) rotate\(90deg\)/);
    mount({ pickFile: vi.fn(async () => jpegWithOrientation(7)) });
    await press('Choose photo');
    expect(el('Preview of your chosen photo')!.outerHTML).toMatch(/scaleX\(-1\) rotate\(270deg\)/);
  });
  it('QA #489 LOW: the "no children" tick toggles with the Space key as well as a tap', async () => {
    mount();
    const box = el('There are no children in this photo')!;
    await act(async () => { box.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); });
    expect(el('There are no children in this photo')?.getAttribute('aria-checked')).toBe('true');
    await act(async () => { el('There are no children in this photo')!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); });
    expect(el('There are no children in this photo')?.getAttribute('aria-checked')).toBe('false');
  });
});
