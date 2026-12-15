// @vitest-environment happy-dom
// 16.06 + 8.06 mounted in the V4+ page editor host: the photo picker gets the on-device JPEG re-encoder, and the editor gets the
// approved roadmap themes of the coach's classes. Flag off = nothing (the existing host test). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const flag = { enabled: true, ready: true };
const picker = vi.hoisted(() => ({ props: null as null | Record<string, unknown> }));
const store = vi.hoisted(() => ({ paths: {} as Record<string, unknown>, rosterFails: false }));
vi.mock('../../../src/auth/client', () => ({ supabase: { auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) } } }));
vi.mock('../../../src/space/mount', () => ({ useSpaceFlag: () => flag }));
vi.mock('../../../src/persona', async orig => ({ ...(await orig<object>()), loadPersona: async () => null }));
vi.mock('../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../../src/roster/service', () => ({ loadRoster: async () => { if (store.rosterFails) throw new Error('down'); return { batches: [{ id: 'b1', name: 'Little Strokes', archived_at: null }, { id: 'b2', name: 'Clay Club', archived_at: null }] }; } }));
vi.mock('../../../src/teachingpath/store', () => ({ loadPath: async (_kv: unknown, _a: string, b: string) => store.paths[b] ?? { batchId: b, draft: null, versions: [] } }));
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
const stage = (name: string) => ({ name, when: 'Week 1', acts: ['a'], signs: ['s'] });
const mount = async (academy?: string) => { await act(async () => { root.render(<PageEditorHost academy={academy} />); }); await act(async () => { await new Promise(r => setTimeout(r, 20)); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); picker.props = null; store.rosterFails = false; store.paths = {}; });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('16.06 photo re-encode mounted in the page editor', () => {
  it('passes the on-device JPEG re-encoder to the photo picker', async () => {
    await mount('a1'); expect(picker.props).not.toBeNull(); expect(picker.props!.reencode).toBe(reencodeJpeg);
  });
});
describe('8.06 approved roadmap passed to the page editor', () => {
  it('offers "Add from my roadmap" only for the class with an approved roadmap', async () => {
    store.paths = { b1: { batchId: 'b1', draft: null, versions: [{ version: 1, stages: [stage('Lines and shapes')], approvedAt: '2026-12-10T00:00:00Z' }] }, b2: { batchId: 'b2', draft: { stages: [stage('Draft')], source: 'ai' }, versions: [] } };
    await mount('a1');
    expect(host.querySelector('[aria-label="Add programme from my roadmap: Little Strokes"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Add programme from my roadmap: Clay Club"]')).toBeNull();
  });
  it('the roadmap list failing to load never blocks the editor: the editor still shows, with no roadmap buttons', async () => {
    store.rosterFails = true; await mount('a1');
    expect(host.querySelector('[data-testid="page-editor-host"]')).not.toBeNull(); expect(host.textContent).not.toContain('from my roadmap');
  });
  it('without an academy id the editor shows and no roadmap is offered', async () => { await mount(undefined); expect(host.querySelector('[data-testid="page-editor-host"]')).not.toBeNull(); expect(host.textContent).not.toContain('from my roadmap'); });
});
