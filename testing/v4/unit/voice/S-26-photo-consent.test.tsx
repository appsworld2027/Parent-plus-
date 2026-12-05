// @vitest-environment happy-dom
// S-26 A photo of a child without recorded consent cannot be published to that child: the picture is not selectable and the coach is told why; children with consent are unaffected.
// Oracle: 05-scenarios.md S-26; prototype postError: "Media blocked. No recorded batch-sharing consent for Kiara." Fixture: Ria consent = yes, Kiara consent = no.
// Screen under test: the Share to Parent review (src/observations/ParentModuleReview.tsx), which is where a feedback note with class photos is published. Database leg: testing/v4/db/voice/S-26-photo-consent.test.ts.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const h = vi.hoisted(() => ({ rpc: vi.fn(async () => ({ data: ['h1'], error: null })), handoffs: [] as any[], media: [] as any[], consents: [] as any[], recipients: ['s0', 's2'] }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-req' }));
vi.mock('../../../../src/auth/client', () => {
  const chain: any = { select: () => chain, eq: () => chain, order: () => chain, limit: async () => ({ data: h.handoffs, error: null }) };
  return { supabase: { rpc: h.rpc, from: () => chain } };
});
vi.mock('../../../../src/observations/service', () => ({ getObservation: async () => ({ observation: { status: 'recorded', revision: 2, session_id: 'sess-1', note: 'Fictional feedback' }, recipients: h.recipients, versions: [] }) }));
vi.mock('../../../../src/class-media/service', () => ({ loadClassMedia: async () => ({ media: h.media, consents: h.consents }), mediaSetupError: (e: unknown) => String(e) }));
vi.mock('../../../../src/roster/service', () => ({ loadRoster: async () => ({ students: [{ id: 's0', name: 'Ria' }, { id: 's2', name: 'Kiara' }] }) }));
vi.mock('../../../../src/observations/OpenParentFeedback', () => ({ OpenParentFeedback: () => null }));
import { ParentModuleReview } from '../../../../src/observations/ParentModuleReview';
import { canUseMedia } from '../../../../src/class-media/model';
import { blocked } from '../../helpers';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const consent = (student_id: string, photos: boolean, sharing: boolean) => ({ student_id, guardian_name: 'Fictional guardian', evidence_note: 'Written permission', allow_photos: photos, allow_videos: photos, allow_parent_sharing: sharing, recorded_at: '2026-12-01T00:00:00Z' });
const photo = (id: string, subjects: string[]) => ({ id, session_id: 'sess-1', subject_ids: subjects, kind: 'photo', object_path: `p/${id}.jpg`, content_type: 'image/jpeg', byte_size: 1024, state: 'ready', created_at: '2026-12-05T04:00:00Z' });
const RIA = consent('s0', true, true), KIARA = consent('s2', false, false);

let root: Root | undefined, host: HTMLElement;
const text = () => host.textContent ?? '';
const tick = async () => { for (let i = 0; i < 15; i++) await act(async () => { await Promise.resolve(); }); };
const find = (name: string, role: string) => [...host.querySelectorAll(`[role="${role}"]`)].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const off = (n?: HTMLElement) => !!n && (n.getAttribute('aria-disabled') === 'true' || (n as HTMLButtonElement).disabled === true);
const press = async (name: string, role = 'button') => { const n = find(name, role); if (!n) throw new Error(`missing ${name}; screen: ${text().slice(0, 400)}`); await act(async () => { n.click(); }); await tick(); };
async function open() {
  rpcReset(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root!.render(<ParentModuleReview academy="a1" observation="o1" revision={2} disabled={false} onWorking={() => {}} />); }); await tick(); await press('Review and share to Parent');
}
const rpcReset = () => h.rpc.mockClear();
beforeEach(() => { h.handoffs = []; h.recipients = ['s0', 's2']; h.media = [photo('m-ria', ['s0']), photo('m-kiara', ['s2']), photo('m-group', ['s0', 's2'])]; h.consents = [RIA, KIARA]; });
afterEach(async () => { await act(async () => { root?.unmount(); }); root = undefined; });

describe('S-26 photo consent: the rule', () => {
  it('S-26 T1 canUseMedia: Ria’s photo is allowed, Kiara’s is not, a group photo needs both, and sharing needs the sharing flag', () => {
    const consents = [RIA, KIARA];
    expect(canUseMedia(consents, ['s0'], 'photo', true)).toBe(true);
    expect(canUseMedia(consents, ['s2'], 'photo', true)).toBe(false);
    expect(canUseMedia(consents, ['s0', 's2'], 'photo', true)).toBe(false);
    expect(canUseMedia([consent('s0', true, false)], ['s0'], 'photo', true)).toBe(false);   // may photograph, may not share with parents
    expect(canUseMedia([consent('s0', true, false)], ['s0'], 'photo', false)).toBe(true);
    expect(canUseMedia([], ['s0'], 'photo', true)).toBe(false);                                // no record at all is "no consent"
    expect(canUseMedia(consents, [], 'photo', true)).toBe(false);
    expect(canUseMedia(consents, ['s0', 's0'], 'photo', true)).toBe(false);                    // duplicated subject ids are refused
  });
});

describe('S-26 photo consent: the share screen', () => {
  it('S-26 T2 with Ria and Kiara selected, Kiara’s photo and the group photo cannot be ticked, and the screen says everyone pictured needs sharing permission', async () => {
    await open();
    expect(off(find('Include class photo 2', 'checkbox'))).toBe(true);   // m-kiara
    expect(off(find('Include class photo 3', 'checkbox'))).toBe(true);   // m-group
    expect(text()).toContain('Everyone pictured needs current sharing permission');
  });

  it('S-26 T3 children with consent are unaffected: with only Ria selected her photo can be ticked and the share sends exactly that photo to Ria', async () => {
    await open(); await press('Parent handoff for Kiara', 'checkbox');
    expect(off(find('Include class photo 1', 'checkbox'))).toBe(false);
    await press('Include class photo 1', 'checkbox'); await press('I reviewed the feedback, recipients and media for parents', 'checkbox'); await press('Share approved feedback to Parent');
    expect(h.rpc).toHaveBeenCalledTimes(1);
    const [name, args] = (h.rpc.mock.calls as any)[0]; expect(name).toBe('queue_parent_feedback');
    expect(args).toMatchObject({ selected_students: ['s0'], selected_media: ['m-ria'] });
  });

  it('S-26 T4 N1 consent withdrawn after publishing shows the handoff as cancelled and kept in history (X9), with no way to open it', async () => {
    h.handoffs = [{ id: 'h1', student_id: 's0', state: 'cancelled', observation_revision: 2 }];
    await open();
    expect(text()).toContain('Ria · revision 2 · Cancelled — retained in history');
  });

  it('S-26 T5 N2 a consent record that allows photos but not sharing still blocks the share tick (batch audience vs private consent)', async () => {
    h.consents = [consent('s0', true, false), consent('s2', true, false)]; await open(); await press('Parent handoff for Kiara', 'checkbox');
    expect(off(find('Include class photo 1', 'checkbox'))).toBe(true);
  });

  blocked('P38', 'S-26 T6 the screen names the child without consent: "Media blocked. No recorded batch-sharing consent for Kiara."', async () => {
    await open();
    expect(text(), 'the block reason must name Kiara').toMatch(/Media blocked\. No recorded [a-z-]+ consent for Kiara\./);
    expect(text()).not.toMatch(/consent for Ria/);
  }, 'V2');

  blocked('P38', 'S-26 T7 a post that has a photo of a child without consent cannot be shared even when that child is the only recipient: Share stays disabled until the photo is removed or consent is recorded', async () => {
    h.recipients = ['s2']; h.media = [photo('m-kiara', ['s2'])]; await open();
    expect(off(find('Include class photo 1', 'checkbox'))).toBe(true);
    expect(text()).toMatch(/Kiara/);   // the reason must say whose consent is missing
    expect(text()).toMatch(/Media blocked/);
  }, 'V2');
});
