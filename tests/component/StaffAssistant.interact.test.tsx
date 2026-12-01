// @vitest-environment happy-dom
// Browserless interaction tests for G7 step 1 (ST-R1, R3, R6, R8): owner card, assistant screen, gate.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/SignOutButton', () => ({ SignOutButton: () => <span>SIGN-OUT</span> }));
import { AssistantsCard } from '../../src/staff/AssistantsCard';
import { AssistantAttendance } from '../../src/staff/AssistantAttendance';
import { AssistantGate } from '../../src/staff/AssistantGate';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { expect(el(l), l).toBeTruthy(); await act(async () => { el(l)!.click(); }); await tick(); };
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const A = 'a1', B1 = 'b1', B2 = 'b2';
const row = (over: any = {}) => ({ id: 'g1', email: 'tara.coach@example.test', granted_at: '2026-11-01T00:00:00Z', expires_at: '2027-01-15T00:00:00Z', revoked_at: null, status: 'active', batches: [{ id: B1, name: 'Art Basics' }], ...over });
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const mountCard = async (rpc: (n: string, a: any) => any) => { const client = { rpc: async (n: string, a: any) => rpc(n, a), from: () => ({}) } as any; await act(async () => { root.render(<AssistantsCard academy={A} client={client} loadBatches={async () => [{ id: B1, name: 'Art Basics' }, { id: B2, name: 'Chess' }]} />); }); await tick(); };

describe('AssistantsCard (owner)', () => {
  it('ST-R8 empty state, then add: needs email and a batch; one call even on a double tap; list refreshes', async () => {
    let list: any[] = []; const calls: any[] = [];
    await mountCard((n, a) => { calls.push([n, a]); if (n === 'list_assistants') return { data: list, error: null }; if (n === 'grant_assistant') { list = [row()]; return { data: 'g1', error: null }; } return { data: null, error: null }; });
    expect(text()).toContain('No assistants yet.');
    await click('Add assistant'); expect(text()).toContain('Enter the assistant’s email.'); expect(calls.some(c => c[0] === 'grant_assistant')).toBe(false);
    await type('Assistant email', 'tara.coach@example.test'); await click('Add assistant'); expect(text()).toContain('Choose at least one batch.');
    await click('Batch Art Basics'); await act(async () => { el('Add assistant')!.click(); el('Add assistant')!.click(); }); await tick();
    expect(calls.filter(c => c[0] === 'grant_assistant')).toHaveLength(1); expect(calls.find(c => c[0] === 'grant_assistant')![1]).toEqual({ target_academy: A, assistant_email: 'tara.coach@example.test', batch_ids: [B1], valid_days: 90 });
    expect(text()).toContain('Assistant added.'); expect(text()).toContain('tara.coach@example.test · Active'); expect(text()).toContain('Art Basics');
  });
  it('ST-R3 remove asks to confirm; Keep cancels; Yes removes and the list shows Removed', async () => {
    let list = [row()]; const calls: string[] = [];
    await mountCard((n) => { calls.push(n); if (n === 'list_assistants') return { data: list, error: null }; if (n === 'revoke_assistant') { list = [row({ status: 'removed', revoked_at: '2026-11-30T00:00:00Z' })]; return { data: true, error: null }; } return { data: null, error: null }; });
    await click('Remove tara.coach@example.test'); await click('Keep'); expect(calls).not.toContain('revoke_assistant');
    await click('Remove tara.coach@example.test'); await click('Yes, remove tara.coach@example.test');
    expect(calls.filter(c => c === 'revoke_assistant')).toHaveLength(1); expect(text()).toContain('Assistant removed.'); expect(text()).toContain('Removed'); expect(el('Remove tara.coach@example.test')).toBeNull();
  });
  it('failure: the server refuses; entries stay and a safe message shows', async () => {
    await mountCard((n) => n === 'list_assistants' ? { data: [], error: null } : { data: null, error: { message: 'x' } });
    await type('Assistant email', 'ghost@example.test'); await click('Batch Chess'); await click('Add assistant');
    expect(text()).toContain('Could not add this assistant.'); expect((el('Assistant email') as HTMLInputElement).value).toBe('ghost@example.test');
  });
  it('load failure shows a retry, not an empty list; retry recovers', async () => {
    let fail = true; await mountCard((n) => n === 'list_assistants' ? (fail ? { data: null, error: { message: 'x' } } : { data: [row({ status: 'expired' })], error: null }) : { data: null, error: null });
    expect(text()).toContain('Assistants could not be loaded.'); expect(text()).not.toContain('No assistants yet.'); fail = false; await click('Try again'); expect(text()).toContain('Expired');
  });
});

const access = { academy_id: A, academy_name: 'Fictional Studio', expires_at: '2027-01-15T00:00:00Z', batches: [{ id: B1, name: 'Art Basics' }] };
const cls = { id: 's1', batch_id: B1, batch_name: 'Art Basics', starts_at: '2026-11-30T10:00:00Z', ends_at: '2026-11-30T11:00:00Z', room: '', status: 'scheduled', attendance_revision: 0 };
const roster = (marks: Record<string, string | null> = {}) => ({ id: 's1', status: 'scheduled', revision: 0, context: 'ctx', students: [{ id: 'st1', name: 'Tara', mark: marks.st1 ?? null }, { id: 'st2', name: 'Ravi', mark: marks.st2 ?? null }] });
const mountAssistant = async (rpc: (n: string, a: any) => any) => { await act(async () => { root.render(<AssistantAttendance access={access} client={{ rpc: async (n: string, a: any) => rpc(n, a) } as any} now={() => new Date('2026-11-30T09:00:00Z')} footer={<span>FOOTER</span>} />); }); await tick(); };
const openLabel = () => host.querySelector('[aria-label^="Open Art Basics"]')!.getAttribute('aria-label')!;

describe('AssistantAttendance (assistant)', () => {
  it('ST-R1 shows only the assistant scope text and offers no owner features', async () => {
    await mountAssistant(n => n === 'assistant_classes' ? { data: [cls], error: null } : { data: null, error: null });
    expect(text()).toContain('Fictional Studio'); expect(text()).toContain('Art Basics'); for (const w of ['Fees', 'Messages', 'Support', 'Students', 'Reports']) expect(text()).not.toContain(w); expect(text()).toContain('FOOTER');
  });
  it('empty and failed states are different; retry works', async () => {
    await mountAssistant(() => ({ data: [], error: null })); expect(text()).toContain('No classes in your batches');
    await act(async () => { root.unmount(); }); root = createRoot(host); let fail = true;
    await mountAssistant(n => n === 'assistant_classes' ? (fail ? { data: null, error: { message: 'x' } } : { data: [cls], error: null }) : { data: null, error: null });
    expect(text()).toContain('Your classes could not be loaded.'); expect(text()).not.toContain('No classes in your batches'); fail = false; await click('Try again'); expect(openLabel()).toBeTruthy();
  });
  it('ST-R6 save needs every student; marks, saves once, returns to the list with a confirmation', async () => {
    const calls: any[] = [];
    await mountAssistant((n, a) => { calls.push([n, a]); if (n === 'assistant_classes') return { data: [cls], error: null }; if (n === 'assistant_class_roster') return { data: roster(), error: null }; if (n === 'assistant_save_attendance') return { data: 1, error: null }; return { data: null, error: null }; });
    await click(openLabel()); await click('Tara present'); await click('Save attendance'); expect(text()).toContain('Mark every student before saving.'); expect(calls.some(c => c[0] === 'assistant_save_attendance')).toBe(false);
    await click('Ravi late'); await act(async () => { el('Save attendance')!.click(); el('Save attendance')!.click(); }); await tick();
    const saves = calls.filter(c => c[0] === 'assistant_save_attendance'); expect(saves).toHaveLength(1); expect(saves[0][1].marks).toEqual([{ student_id: 'st1', status: 'present' }, { student_id: 'st2', status: 'late' }]);
    expect(text()).toContain('Attendance saved.'); expect(openLabel()).toBeTruthy();
  });
  it('DEF-B1 a class with saved marks is read-only: marks shown as text, no buttons to change them, no Save, a plain reason', async () => {
    const calls: string[] = [];
    await mountAssistant((n) => { calls.push(n); return n === 'assistant_classes' ? { data: [{ ...cls, attendance_revision: 1 }], error: null } : n === 'assistant_class_roster' ? { data: { ...roster({ st1: 'present', st2: 'absent' }), revision: 1 }, error: null } : { data: 2, error: null }; });
    await click(openLabel()); expect(text()).toContain('Attendance is already saved. Ask the coach to correct it.'); expect(text()).toContain('Tara'); expect(text()).toContain('present'); expect(text()).toContain('absent');
    expect(el('Tara present')).toBeNull(); expect(el('Save attendance')).toBeNull(); expect(el('Mark everyone present')).toBeNull(); expect(el('Back to classes')).toBeTruthy();
    expect(calls).not.toContain('assistant_save_attendance');
  });
  it('Mark everyone present fills all students of an unmarked class', async () => {
    await mountAssistant(n => n === 'assistant_classes' ? { data: [cls], error: null } : n === 'assistant_class_roster' ? { data: roster(), error: null } : { data: 2, error: null });
    await click(openLabel()); await click('Mark everyone present'); expect(el('Ravi present')!.getAttribute('aria-checked')).toBe('true'); expect(el('Tara present')!.getAttribute('aria-checked')).toBe('true');
  });
  it('a save refused as already saved (marks arrived meanwhile) says so and saves nothing', async () => {
    await mountAssistant(n => n === 'assistant_classes' ? { data: [cls], error: null } : n === 'assistant_class_roster' ? { data: roster(), error: null } : { data: null, error: { message: 'Attendance is already saved; ask the coach to correct it', code: '22023' } });
    await click(openLabel()); await click('Mark everyone present'); await click('Save attendance'); expect(text()).toContain('Attendance is already saved. Ask the coach to correct it.'); expect(text()).not.toContain('Attendance saved.');
  });
  it('a conflict or ended access keeps the roster, saves nothing and says why', async () => {
    for (const [code, msg] of [['40001', 'changed while you were marking'], ['42501', 'access to this class has ended']] as const) {
      await act(async () => { root.unmount(); }); root = createRoot(host);
      await mountAssistant(n => n === 'assistant_classes' ? { data: [cls], error: null } : n === 'assistant_class_roster' ? { data: roster(), error: null } : { data: null, error: { message: 'x', code } });
      await click(openLabel()); await click('Mark everyone present'); await click('Save attendance'); expect(text()).toContain(msg); expect(el('Tara present')).toBeTruthy(); expect(text()).not.toContain('Attendance saved.');
    }
  });
  it('a cancelled class cannot be saved; a roster that fails to open shows an error', async () => {
    await mountAssistant(n => n === 'assistant_classes' ? { data: [{ ...cls, status: 'cancelled' }], error: null } : { data: { ...roster(), status: 'cancelled' }, error: null });
    await click(openLabel()); expect(text()).toContain('This class is cancelled.'); expect(el('Save attendance')!.getAttribute('aria-disabled')).toBe('true');
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mountAssistant(n => n === 'assistant_classes' ? { data: [cls], error: null } : { data: null, error: { message: 'x' } }); await click(openLabel()); expect(text()).toContain('This class could not be opened.');
  });
});

describe('AssistantGate (ST-R8)', () => {
  const mountGate = async (rpc: (n: string) => any) => { await act(async () => { root.render(<AssistantGate fallback={<span>ACADEMY-SETUP</span>} client={{ rpc: async (n: string) => rpc(n) } as any} signOut={<span>SIGN-OUT</span>} />); }); await tick(); };
  it('not an assistant -> academy setup', async () => { await mountGate(() => ({ data: null, error: null })); expect(text()).toContain('ACADEMY-SETUP'); });
  it('active assistant -> attendance screen, never academy setup', async () => { await mountGate(n => n === 'assistant_my_access' ? { data: access, error: null } : { data: [], error: null }); expect(text()).toContain('Fictional Studio'); expect(text()).not.toContain('ACADEMY-SETUP'); expect(text()).toContain('SIGN-OUT'); });
  it('a failed access check is an error with retry, not academy setup; retry recovers', async () => {
    let fail = true; await mountGate(n => n === 'assistant_my_access' ? (fail ? { data: null, error: { message: 'x' } } : { data: null, error: null }) : { data: [], error: null });
    expect(text()).toContain('Your access could not be checked.'); expect(text()).not.toContain('ACADEMY-SETUP'); fail = false; await click('Try again'); expect(text()).toContain('ACADEMY-SETUP');
  });
});

const TOK = 'ab'.repeat(32);
const inv = (over: any = {}) => ({ id: 'i1', created_at: '2026-11-30T00:00:00Z', expires_at: '2026-12-07T00:00:00Z', valid_days: 90, status: 'pending', batches: [{ id: B1, name: 'Art Basics' }], ...over });
describe('AssistantsCard invites (IN-2, IN-6)', () => {
  const mountInv = async (rpc: (n: string, a: any) => any, copy?: (t: string) => Promise<boolean>) => { const client = { rpc: async (n: string, a: any) => rpc(n, a), from: () => ({}) } as any; await act(async () => { root.render(<AssistantsCard academy={A} client={client} origin="https://app.example.test" copy={copy} loadBatches={async () => [{ id: B1, name: 'Art Basics' }, { id: B2, name: 'Chess' }]} />); }); await tick(); };
  it('needs a batch; creates once on double tap; shows the link once with a copy button; the list never shows the token', async () => {
    let invites: any[] = []; const calls: any[] = []; const copied: string[] = [];
    await mountInv((n, a) => { calls.push([n, a]); if (n === 'list_assistants') return { data: [], error: null }; if (n === 'list_assistant_invites') return { data: invites, error: null }; if (n === 'create_assistant_invite') { invites = [inv()]; return { data: { id: 'i1', token: TOK, expires_at: '2026-12-07T00:00:00Z' }, error: null }; } return { data: null, error: null }; }, async t => { copied.push(t); return true; });
    await click('Create invite link'); expect(text()).toContain('Choose at least one batch.'); expect(calls.some(c => c[0] === 'create_assistant_invite')).toBe(false);
    await click('Batch Art Basics'); await act(async () => { el('Create invite link')!.click(); el('Create invite link')!.click(); }); await tick();
    expect(calls.filter(c => c[0] === 'create_assistant_invite')).toHaveLength(1); expect(calls.find(c => c[0] === 'create_assistant_invite')![1]).toEqual({ target_academy: A, batch_ids: [B1], valid_days: 90 });
    expect((el('Invite link') as HTMLInputElement).value).toBe(`https://app.example.test/?assistant_invite=${TOK}`); expect(text()).toContain('shown only once');
    await click('Copy link'); expect(copied).toEqual([`https://app.example.test/?assistant_invite=${TOK}`]); expect(text()).toContain('Link copied.');
    expect(text()).toContain('Pending invite'); expect(host.innerHTML.split(TOK).length - 1).toBe(1); // only inside the one link box
    await click('Hide link'); expect(host.innerHTML).not.toContain(TOK);
  });
  it('a copy failure says so and keeps the link visible', async () => {
    await mountInv((n) => n === 'create_assistant_invite' ? { data: { id: 'i1', token: TOK, expires_at: '2026-12-07T00:00:00Z' }, error: null } : { data: [], error: null }, async () => false);
    await click('Batch Chess'); await click('Create invite link'); await click('Copy link'); expect(text()).toContain('Could not copy'); expect(el('Invite link')).toBeTruthy();
  });
  it('cancel invite confirms, calls once, and the list shows Cancelled', async () => {
    let rows = [inv()]; const calls: string[] = [];
    await mountInv((n) => { calls.push(n); if (n === 'list_assistant_invites') return { data: rows, error: null }; if (n === 'revoke_assistant_invite') { rows = [inv({ status: 'revoked' })]; return { data: true, error: null }; } return { data: [], error: null }; });
    await click('Cancel invite 1'); await click('Keep invite'); expect(calls).not.toContain('revoke_assistant_invite'); await click('Cancel invite 1'); await click('Yes, cancel invite 1');
    expect(calls.filter(c => c === 'revoke_assistant_invite')).toHaveLength(1); expect(text()).toContain('Cancelled'); expect(el('Cancel invite 1')).toBeNull();
  });
  it('a failed create keeps the batch choice and shows a safe message', async () => {
    await mountInv((n) => n === 'create_assistant_invite' ? { data: null, error: { message: 'secret' } } : { data: [], error: null });
    await click('Batch Chess'); await click('Create invite link'); expect(text()).toContain('could not be created'); expect(text()).not.toContain('secret'); expect(el('Invite link')).toBeNull();
  });
});

describe('AssistantGate redeems an invite (IN-4, IN-6)', () => {
  const mountG = async (rpc: (n: string, a: any) => any, token: string | null) => { await act(async () => { root.render(<AssistantGate fallback={<span>ACADEMY-SETUP</span>} client={{ rpc: async (n: string, a: any) => rpc(n, a) } as any} signOut={<span>SIGN-OUT</span>} takeToken={() => token} />); }); await tick(); };
  it('a valid token joins, then shows the attendance screen, never academy setup', async () => {
    let joined = false; const calls: any[] = [];
    await mountG((n, a) => { calls.push([n, a]); if (n === 'redeem_assistant_invite') { joined = true; return { data: { academy_name: 'Fictional Studio' }, error: null }; } if (n === 'assistant_my_access') return { data: joined ? access : null, error: null }; return { data: [], error: null }; }, TOK);
    expect(calls[0]).toEqual(['redeem_assistant_invite', { invite_token: TOK }]); expect(text()).toContain('Fictional Studio'); expect(text()).not.toContain('ACADEMY-SETUP');
  });
  it('a failed redeem shows one plain message above the normal screen and creates nothing', async () => {
    await mountG((n) => n === 'redeem_assistant_invite' ? { data: null, error: { message: 'Invite unavailable' } } : { data: null, error: null }, TOK);
    expect(text()).toContain('This invite link cannot be used.'); expect(text()).toContain('ACADEMY-SETUP');
  });
  it('no token: nothing is redeemed', async () => { const calls: string[] = []; await mountG(n => { calls.push(n); return { data: null, error: null }; }, null); expect(calls).toEqual(['assistant_my_access']); expect(text()).not.toContain('cannot be used'); });
  it('a token plus an unreachable access check still shows retry, not setup', async () => {
    await mountG(n => n === 'redeem_assistant_invite' ? { data: { academy_name: 'X' }, error: null } : { data: null, error: { message: 'x' } }, TOK); expect(text()).toContain('Your access could not be checked.'); expect(text()).not.toContain('ACADEMY-SETUP');
  });
});
