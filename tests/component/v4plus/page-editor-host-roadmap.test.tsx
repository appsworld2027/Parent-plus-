// @vitest-environment happy-dom
// 8.06 rendered-host proof: PageEditorHost reads approved roadmaps (loadApprovedRoadmaps over batches + the device-stored teaching path)
// and PageEditorV2 renders "Add from my roadmap" for them. Only the network client and storage are faked. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const flag = { enabled: true, ready: true };
const store = vi.hoisted(() => ({ batches: [] as { id: string; name: string; academy_id: string }[], paths: {} as Record<string, string> }));
vi.mock('../../../src/auth/client', () => ({ supabase: {
  auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  from: () => ({ select: () => ({ is: async () => ({ data: store.batches, error: null }) }) }),
} }));
vi.mock('../../../src/space/mount', () => ({ useSpaceFlag: () => flag }));
vi.mock('../../../src/persona', async orig => ({ ...(await orig<object>()), loadPersona: async () => null }));
vi.mock('../../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => store.paths[k] ?? null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../../src/creative/ui', () => ({ CoachPhotoPicker: () => null, reencodeJpeg: async () => null }));
vi.mock('../../../src/coachpage/editorService', () => ({
  loadMyPageV2: async () => ({ eligible: true, status: 'off', token: null, v1: { activity: 'Drawing', about: 'Weekend drawing classes for young children, taught my way.', age_group: '4 to 7', area: 'Fictional Area', price_note: '' },
    v2: { slug: '', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [] }, photoFolder: null, photoPath: null, unpublishedChanges: false, removed: [] }),
  loadProfileName: async () => 'Ananya Rao', pagePhotoUrl: async () => null, removePagePhoto: async () => ({ ok: true }), saveEditor: async () => { throw new Error('unused'); }, savePagePhoto: async () => ({ ok: true }),
}));
vi.mock('../../../src/coachpage/service', async orig => ({ ...(await orig<object>()), loadChildNames: async () => ['Fictional Kid'] }));
import { PageEditorHost } from '../../../src/coachpage/PageEditorHost';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const mount = async () => { await act(async () => { root.render(<PageEditorHost />); }); await act(async () => { await new Promise(r => setTimeout(r, 30)); }); };
const approved = (batch: string, themes: string[]) => JSON.stringify({ batchId: batch, draft: null, versions: [{ version: 1, approvedAt: '2026-12-01T10:00:00.000Z', stages: themes.map(name => ({ name, when: 'Month', acts: ['Fictional activity'], signs: ['Fictional sign'] })) }] });
const labels = () => [...host.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label'));
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); store.batches = []; store.paths = {}; });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('8.06 PageEditorHost passes the approved roadmap to the editor', () => {
  it('offers "Add from my roadmap" for a class with an approved roadmap, and only for that class', async () => {
    store.batches = [{ id: 'b1', name: 'Little Strokes', academy_id: 'a1' }, { id: 'b2', name: 'Sat Clay', academy_id: 'a1' }];
    store.paths['teachingpath:v1:a1:b1'] = approved('b1', ['Lines and shapes', 'Shading']); // b2 has no approved roadmap
    await mount();
    expect(labels()).toContain('Add programme from my roadmap: Little Strokes');
    expect(labels()).not.toContain('Add programme from my roadmap: Sat Clay');
  });
  it('offers nothing when no class has an approved roadmap (empty state)', async () => {
    store.batches = [{ id: 'b1', name: 'Little Strokes', academy_id: 'a1' }];
    await mount();
    expect(labels().filter(l => String(l).startsWith('Add programme from my roadmap'))).toEqual([]);
    expect(labels()).toContain('Add a programme');
  });
});
