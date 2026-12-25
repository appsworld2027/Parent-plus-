// @vitest-environment happy-dom
// FB16 S4 UI (lane P217): space switcher, owner Invite-a-coach card, invite accept screen, Confirm changes. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpaceSwitcher } from '../../src/spaces/SpaceSwitcher';
import { InviteCoachCard } from '../../src/spaces/InviteCoachCard';
import { CoachInviteScreen } from '../../src/spaces/CoachInviteScreen';
import { ConfirmChangesCard } from '../../src/spaces/ConfirmChangesCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { expect(el(l), l).toBeTruthy(); await act(async () => { el(l)!.click(); }); await tick(); };
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const mount = async (node: React.ReactNode) => { await act(async () => { root.render(node); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const TOKEN = 'b'.repeat(64);
const own = { id: 's1', name: 'Meera Music', timezone: 'Asia/Kolkata', currency: 'INR', role: 'owner' as const, isOwn: true };
const guest = { id: 's2', name: 'Sunrise Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: 'coach' as const, isOwn: false };

describe('FB16-S4ui-05 space switcher', () => {
  it('shows nothing with one space or none, so a coach with a single space sees no change', async () => {
    await mount(<SpaceSwitcher spaces={[own]} activeId="s1" onSelect={() => undefined} />); expect(text()).toBe('');
    await mount(<SpaceSwitcher spaces={[]} activeId={null} onSelect={() => undefined} />); expect(text()).toBe('');
  });
  it('lists own space first with the teaching business profile label, marks the open one, and selects another', async () => {
    const picked: string[] = [];
    await mount(<SpaceSwitcher spaces={[own, guest]} activeId="s1" onSelect={id => picked.push(id)} />);
    expect(text()).toContain('Meera Music · Teaching business profile'); expect(text()).toContain('Sunrise Academy · Coach');
    expect(text().indexOf('Meera Music')).toBeLessThan(text().indexOf('Sunrise'));
    expect(el('Open Meera Music · Teaching business profile')!.getAttribute('aria-pressed')).toBe('true');
    expect(el('Open Sunrise Academy · Coach')!.getAttribute('aria-pressed')).toBe('false');
    await click('Open Sunrise Academy · Coach'); expect(picked).toEqual(['s2']);
    await click('Open Meera Music · Teaching business profile'); expect(picked).toEqual(['s2']); // already open: no call
  });
});

const batches = async () => [{ id: 'b1', name: 'Clay' }, { id: 'b2', name: 'Painting' }];
const mountInvite = async (rpc: (n: string, a: any) => any, copy = async () => true) => { const client = { rpc: async (n: string, a: any) => rpc(n, a) } as any; await mount(<InviteCoachCard academy="a1" client={client} loadBatches={batches} origin="https://app.example.test" copy={copy} />); };
describe('FB16-S4ui-06 owner Invite-a-coach card', () => {
  it('empty state, name required, then creates an invite with no class, shows the link once and lists it', async () => {
    let list: any[] = []; const calls: any[] = [];
    await mountInvite((n, a) => { calls.push([n, a]); if (n === 'list_coach_invites') return { data: list, error: null }; if (n === 'create_coach_invite') { list = [{ id: 'i1', created_at: '2026-12-16T00:00:00Z', expires_at: '2026-12-30T00:00:00Z', email: null, profile: { name: 'Meera' }, class_name: null, status: 'pending' }]; return { data: { id: 'i1', token: TOKEN, expires_at: '2026-12-30T00:00:00Z' }, error: null }; } return { data: null, error: null }; });
    expect(text()).toContain('Invite a coach'); expect(text()).toContain('No invites yet.'); expect(text()).toContain('private to you until the coach confirms');
    await click('Create invite link'); expect(text()).toContain('Enter the coach’s name'); expect(calls.some(c => c[0] === 'create_coach_invite')).toBe(false);
    await type('Coach name', 'Meera'); await act(async () => { el('Create invite link')!.click(); el('Create invite link')!.click(); }); await tick();
    expect(calls.filter(c => c[0] === 'create_coach_invite')).toHaveLength(1);
    expect(calls.find(c => c[0] === 'create_coach_invite')![1]).toEqual({ target_academy: 'a1', batch_id_in: null, profile_in: { name: 'Meera' }, email_in: null });
    expect((el('Invite link') as HTMLInputElement).value).toBe(`https://app.example.test/?coach_invite=${TOKEN}`);
    expect(text()).toContain('shown only once'); expect(text()).toContain('Meera · Pending invite');
    await click('Hide link'); expect(el('Invite link')).toBeNull(); expect(text()).not.toContain(TOKEN);
  });
  it('with a class: the chosen class goes with the invite; phone and email are sent when given', async () => {
    const calls: any[] = [];
    await mountInvite((n, a) => { calls.push([n, a]); return n === 'list_coach_invites' ? { data: [], error: null } : { data: { id: 'i2', token: TOKEN, expires_at: '2026-12-30T00:00:00Z' }, error: null }; });
    await click('Class Clay'); await type('Coach name', 'Meera'); await type('Coach phone', '+910000000001'); await type('Coach email', 'meera@example.test'); await click('Create invite link');
    expect(calls.find(c => c[0] === 'create_coach_invite')![1]).toEqual({ target_academy: 'a1', batch_id_in: 'b1', profile_in: { name: 'Meera', phone: '+910000000001' }, email_in: 'meera@example.test' });
    await type('Coach name', 'Ravi'); await click('Class Clay'); await click('Class Painting'); expect(['No class yet', 'Class Clay', 'Class Painting'].map(n => [el(n)!.getAttribute('role'), el(n)!.getAttribute('aria-checked')])).toEqual([['radio', 'false'], ['radio', 'false'], ['radio', 'true']]); // one of them, and it looks like one of them (QA-DEF-14020)
    await click('No class yet'); await click('Create invite link');
    expect(calls.filter(c => c[0] === 'create_coach_invite')[1][1].batch_id_in).toBeNull();
  });
  it('a refused create shows the safe message and no link; a failed list says so with Try again', async () => {
    await mountInvite((n) => n === 'list_coach_invites' ? { data: [], error: null } : { data: null, error: { message: 'boom' } });
    await type('Coach name', 'Meera'); await click('Create invite link');
    expect(text()).toContain('Could not create the invite'); expect(el('Invite link')).toBeNull();
    await mountInvite(() => ({ data: null, error: { message: 'x' } })); expect(text()).toContain('Invites could not be loaded.'); expect(el('Try again')).toBeTruthy();
  });
  it('cancel asks to confirm, Keep cancels, Yes revokes once; only pending invites can be cancelled', async () => {
    let list: any[] = [{ id: 'i1', created_at: '2026-12-16T00:00:00Z', expires_at: '2026-12-30T00:00:00Z', email: null, profile: { name: 'Meera' }, class_name: 'Clay', status: 'pending' }, { id: 'i2', created_at: '2026-12-10T00:00:00Z', expires_at: '2026-12-11T00:00:00Z', email: null, profile: null, class_name: null, status: 'expired' }]; const calls: string[] = [];
    await mountInvite((n) => { calls.push(n); if (n === 'list_coach_invites') return { data: list, error: null }; if (n === 'revoke_coach_invite') { list = [{ ...list[0], status: 'revoked' }]; return { data: true, error: null }; } return { data: null, error: null }; });
    expect(text()).toContain('Meera · Pending invite'); expect(text()).toContain('Clay'); expect(text()).toContain('Expired'); expect(el('Cancel invite 2')).toBeNull();
    await click('Cancel invite 1'); await click('Keep invite'); expect(calls).not.toContain('revoke_coach_invite');
    await click('Cancel invite 1'); await click('Yes, cancel invite 1'); expect(calls.filter(c => c === 'revoke_coach_invite')).toHaveLength(1); expect(text()).toContain('Invite cancelled.'); expect(text()).toContain('Cancelled');
  });
});

const prev = { academy_name: 'Sunrise Academy', class_name: 'Clay', profile: { name: 'Meera', phone: '+910000000001', gender: 'F', expertise: ['Pottery'] }, expires_at: '2026-12-30T00:00:00Z' };
const mountScreen = async (rpc: (n: string, a: any) => any, over: any = {}) => { const done = vi.fn(), close = vi.fn(); const client = { rpc: async (n: string, a: any) => rpc(n, a) } as any; await mount(<CoachInviteScreen token={TOKEN} client={client} onDone={done} onClose={close} {...over} />); return { done, close }; };
describe('V6-SCR-12 a coach asked the owner to change their role', () => {
  it('the owner sees who asked on the invite card and can clear it; nothing shows when nobody asked or the database is older', async () => {
    let open = [{ id: 'r1', name: 'Fictional Asha', asked_at: '2026-12-23T00:00:00Z' }]; const calls: string[] = [];
    await mountInvite((n, a) => { calls.push(n); if (n === 'v6_role_requests') return { data: open, error: null }; if (n === 'v6_role_request_seen') { expect(a).toEqual({ p_request: 'r1' }); open = []; return { data: true, error: null }; } return { data: [], error: null }; });
    expect(text()).toContain('Fictional Asha asked you to change their role.');
    await click('Done with Fictional Asha’s request'); expect(text()).not.toContain('asked you to change their role');
    await mountInvite((n) => n === 'v6_role_requests' ? { data: null, error: { code: 'PGRST202' } } : { data: [], error: null });
    expect(text()).not.toContain('asked you'); expect(text()).toContain('No invites yet.');
  });
});

describe('FB16-S4ui-07 coach accepts or declines an invite (with or without a class)', () => {
  it('loading, then shows academy, class and the proposed details to confirm; accept joins once and continues', async () => {
    const calls: any[] = [];
    const { done } = await mountScreen((n, a) => { calls.push([n, a]); return n === 'preview_coach_invite' ? { data: prev, error: null } : { data: { academy_id: 'a9', academy_name: 'Sunrise Academy', profile: prev.profile }, error: null }; });
    expect(text()).toContain('Sunrise Academy'); expect(text()).toContain('Class: Clay'); expect(text()).toContain('Meera'); expect(text()).toContain('+910000000001'); expect(text()).toContain('Check these details');
    await act(async () => { el('Accept and join')!.click(); el('Accept and join')!.click(); }); await tick();
    expect(calls.filter(c => c[0] === 'accept_coach_invite')).toHaveLength(1); expect(calls.find(c => c[0] === 'accept_coach_invite')![1]).toEqual({ invite_token: TOKEN });
    expect(text()).toContain('You joined Sunrise Academy'); await click('Continue'); expect(done).toHaveBeenCalledTimes(1);
  });
  it('without a class it says so and asks for no class details', async () => {
    await mountScreen(() => ({ data: { ...prev, class_name: null, profile: null }, error: null }));
    expect(text()).toContain('No class yet'); expect(text()).not.toContain('Check these details'); expect(text()).toContain('Sunrise Academy');
  });
  it('decline answers once and closes; a failed accept keeps the screen with a safe message', async () => {
    const calls: string[] = [];
    const { close } = await mountScreen((n) => { calls.push(n); return n === 'preview_coach_invite' ? { data: prev, error: null } : n === 'accept_coach_invite' ? { data: null, error: { message: 'x' } } : { data: true, error: null }; });
    await click('Accept and join'); expect(text()).toContain('This invite is not available'); expect(el('Accept and join')).toBeTruthy();
    await click('Decline'); expect(calls.filter(c => c === 'decline_coach_invite')).toHaveLength(1); expect(text()).toContain('You declined'); await click('Close'); expect(close).toHaveBeenCalledTimes(1);
  });
  it('an unavailable invite shows one neutral message and Close; nothing about the academy leaks', async () => {
    const { close } = await mountScreen(() => ({ data: null, error: { message: 'Invite not available' } }));
    expect(text()).toContain('This invite is not available'); expect(text()).not.toContain('Sunrise'); await click('Close'); expect(close).toHaveBeenCalled();
  });
});

const NOW = new Date('2026-12-16T10:00:00Z');
const ch = (o: any = {}) => ({ id: 'c1', entity: 'batch', entity_id: 'b1', action: 'update', patch: { room: 'Room 7' }, status: 'pending', created_at: '2026-12-16T08:00:00Z', due_at: '2026-12-17T08:00:00Z', exempt: false, mine: false, proposer_name: 'Meera', ...o });
const mountChanges = async (rpc: (n: string, a: any) => any, side: 'owner' | 'coach' = 'owner', extra: any = {}) => { const client = { rpc: async (n: string, a: any) => rpc(n, a) } as any; await mount(<ConfirmChangesCard academy="a1" side={side} client={client} now={() => NOW} {...extra} />); };
describe('FB16-S4ui-08 owner Confirm changes and notices to both sides', () => {
  it('owner: empty state; error state with Try again; hidden when empty on Today', async () => {
    await mountChanges(() => ({ data: [], error: null })); expect(text()).toContain('Nothing is waiting for you.');
    await mountChanges(() => ({ data: null, error: { message: 'x' } })); expect(text()).toContain('Changes could not be loaded.'); expect(el('Try again')).toBeTruthy();
    await mountChanges(() => ({ data: [], error: null }), 'owner', { hideWhenEmpty: true }); expect(text()).toBe('');
    await mountChanges(() => ({ data: null, error: { message: 'x' } }), 'owner', { hideWhenEmpty: true }); expect(text()).toBe(''); // quiet on Today when the service is not there yet
    await mountChanges(() => ({ data: [ch()], error: null }), 'owner', { hideWhenEmpty: true }); expect(text()).toContain('Meera wants to change');
  });
  it('owner sees who asked, what, and the deadline; Confirm answers once with a notice; phone numbers say they need an answer', async () => {
    let list = [ch(), ch({ id: 'c2', entity: 'guardian_phone', entity_id: 's1', patch: { phone: '+910000000009' }, exempt: true, due_at: null })]; const calls: any[] = [];
    await mountChanges((n, a) => { calls.push([n, a]); if (n === 'list_pending_changes') return { data: list, error: null }; list = list.filter(x => x.id !== a.target_change); return { data: 'approved', error: null }; });
    expect(text()).toContain('Meera wants to change room to “Room 7”'); expect(text()).toContain('confirms by itself'); expect(text()).toContain('Needs your answer'); expect(text()).toContain('guardian phone to +910000000009');
    await act(async () => { el('Confirm: room to “Room 7”')!.click(); el('Confirm: room to “Room 7”')!.click(); }); await tick();
    expect(calls.filter(c => c[0] === 'decide_change')).toHaveLength(1); expect(calls.find(c => c[0] === 'decide_change')![1]).toEqual({ target_change: 'c1', approve: true });
    expect(text()).toContain('Confirmed. The change is live.'); expect(el('Confirm: room to “Room 7”')).toBeNull();
  });
  it('Decline sends approve=false and tells the owner the old value stays; a failed answer changes nothing', async () => {
    const calls: any[] = []; let fail = true;
    await mountChanges((n, a) => { calls.push([n, a]); if (n === 'list_pending_changes') return { data: [ch()], error: null }; return fail ? { data: null, error: { message: 'x' } } : { data: 'rejected', error: null }; });
    await click('Decline: room to “Room 7”'); expect(text()).toContain('Could not save your answer'); expect(el('Decline: room to “Room 7”')).toBeTruthy();
    fail = false; await click('Decline: room to “Room 7”'); expect(calls.filter(c => c[0] === 'decide_change').at(-1)[1]).toEqual({ target_change: 'c1', approve: false }); expect(text()).toContain('Declined. The old value stays');
  });
  it('a change past 24 hours reads as confirmed (by time) and has no buttons; recent decided changes show as notices', async () => {
    await mountChanges(() => ({ data: [ch({ created_at: '2026-12-15T09:00:00Z', due_at: '2026-12-16T09:00:00Z' }), ch({ id: 'c3', status: 'rejected', patch: { capacity: 12 } })], error: null }));
    expect(el('Confirm: room to “Room 7”')).toBeNull(); expect(text()).toContain('Confirmed and live.'); expect(text()).toContain('Declined. The old value stays');
  });
  it('coach: sees only their own requests as notices with a next action, and no decision buttons', async () => {
    await mountChanges(() => ({ data: [ch({ mine: true }), ch({ id: 'c4', mine: true, status: 'rejected', patch: { capacity: 12 } }), ch({ id: 'c5', mine: false })], error: null }), 'coach');
    expect(text()).toContain('Your change requests'); expect(text()).toContain('Waiting for the owner'); expect(text()).toContain('You can send a new request'); expect(text()).not.toContain('Meera wants');
    expect(host.querySelectorAll('[aria-label^="Confirm:"]').length).toBe(0); expect(host.querySelectorAll('[aria-label^="Decline:"]').length).toBe(0);
    await mountChanges(() => ({ data: [], error: null }), 'coach'); expect(text()).toContain('No change requests.');
  });
});
