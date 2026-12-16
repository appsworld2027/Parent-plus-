// @vitest-environment happy-dom
// 16.06 mounted in the V4+ page editor host: the photo picker gets the on-device JPEG re-encoder (the 8.06 roadmap wiring is #545's). Flag off = nothing (the existing host test). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const flag = { enabled: true, ready: true };
const picker = vi.hoisted(() => ({ props: null as null | Record<string, unknown> }));
vi.mock('../../../src/auth/client', () => ({ supabase: { auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) } } }));
vi.mock('../../../src/space/mount', () => ({ useSpaceFlag: () => flag }));
vi.mock('../../../src/persona', async orig => ({ ...(await orig<object>()), loadPersona: async () => null }));
vi.mock('../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../../src/creative/ui', async () => ({ CoachPhotoPicker: (p: Record<string, unknown>) => { picker.props = p; return null; }, reencodeJpeg: (await vi.importActual<typeof import('../../../src/creative/reencode')>('../../../src/creative/reencode')).reencodeJpeg }));
vi.mock('../../../src/coachpage/editorService', () => ({
  loadMyPageV2: async () => ({ eligible: true, status: 'off', token: null, v1: { activity: 'Drawing', about: 'Weekend drawing classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' },
    v2: { slug: '', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] }, photoFolder: null, photoPath: null, unpublishedChanges: false, removed: [] }),
  loadProfileName: async () => 'Ananya Rao', pagePhotoUrl: async () => null, removePagePhoto: async () => ({ ok: true }), saveEditor: async () => { throw new Error('unused'); },
  savePagePhoto: async () => ({ ok: true }),
}));
vi.mock('../../../src/coachpage/service', async orig => ({ ...(await orig<object>()), loadChildNames: async () => ['Fictional Kid'] }));
import { PageEditorHost } from '../../../src/coachpage/PageEditorHost';
import { reencodeJpeg } from '../../../src/creative/reencode';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const mount = async () => { await act(async () => { root.render(<PageEditorHost />); }); await act(async () => { await new Promise(r => setTimeout(r, 20)); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); picker.props = null; });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('16.06 photo re-encode mounted in the page editor', () => {
  it('passes the on-device JPEG re-encoder to the photo picker', async () => {
    await mount(); expect(picker.props).not.toBeNull(); expect(picker.props!.reencode).toBe(reencodeJpeg);
  });
});
