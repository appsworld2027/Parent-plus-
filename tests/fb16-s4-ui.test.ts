// FB16 S4 UI (lane P217): pure rules behind the space switcher, invite capture and change wording. Fictional data only.
import { describe, expect, it } from 'vitest';
import { SPACE_LABEL, spaceChoiceLabel, spaceToAcademy, type Space } from '../src/spaces/spaces';
import { captureCoachInvite, forgetCoachInvite, peekCoachInvite } from '../src/spaces/inviteCapture';
import { inviteService, COACH_INVITE_PARAM } from '../src/spaces/links';
import { MENU_ROWS } from '../src/ui/menuRows';
import { changesService, describePatch, noticeFor, type Change } from '../src/spaces/changes';

const TOKEN = 'a'.repeat(64);
const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const own: Space = { id: 's1', name: 'Meera Music', timezone: 'Asia/Kolkata', currency: 'INR', role: 'owner', isOwn: true };
const guest: Space = { id: 's2', name: 'Sunrise Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: 'coach', isOwn: false };

describe('FB16-S4ui-01 space labels', () => {
  it('names the own space with the teaching business profile label and a linked space with its role', () => {
    expect(SPACE_LABEL).toBe('Teaching business profile');
    expect(spaceChoiceLabel(own)).toBe('Meera Music · Teaching business profile');
    expect(spaceChoiceLabel(guest)).toBe('Sunrise Academy · Coach');
    expect(spaceChoiceLabel({ ...guest, role: 'admin' })).toBe('Sunrise Academy · Admin');
  });
  it('maps a space to the academy shape the shell uses, keeping the role', () => {
    expect(spaceToAcademy(guest)).toEqual({ id: 's2', name: 'Sunrise Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: 'coach' });
    expect(spaceToAcademy(own).role).toBe('owner');
  });
});

describe('FB16-S4ui-02 invite capture keeps the token off the address bar, in this tab only', () => {
  it('stores a valid token, strips it from the URL, and peek does not consume it', () => {
    const storage = mem(); let url = '';
    expect(captureCoachInvite({ storage, location: { search: `?${COACH_INVITE_PARAM}=${TOKEN}&x=1`, pathname: '/', hash: '' }, replaceUrl: u => { url = u; } })).toBe(true);
    expect(url).toBe('/?x=1'); expect(peekCoachInvite(storage)).toBe(TOKEN); expect(peekCoachInvite(storage)).toBe(TOKEN);
    forgetCoachInvite(storage); expect(peekCoachInvite(storage)).toBeNull();
  });
  it('ignores a malformed token and never stores it', () => {
    const storage = mem();
    expect(captureCoachInvite({ storage, location: { search: `?${COACH_INVITE_PARAM}=nope`, pathname: '/', hash: '' }, replaceUrl: () => undefined })).toBe(false);
    expect(peekCoachInvite(storage)).toBeNull();
  });
  it('a stored value that is not 64 hex is never returned', () => { const storage = mem(); storage.setItem('parentplus.coach-invite', 'zzz'); expect(peekCoachInvite(storage)).toBeNull(); });
});

describe('FB16-S4ui-03 invite list and cancel (owner)', () => {
  const rows = [{ id: 'i1', created_at: '2026-12-16T00:00:00Z', expires_at: '2026-12-30T00:00:00Z', email: null, profile: { name: 'Meera' }, class_name: 'Clay', status: 'pending' }, { id: 'i2', status: 'weird' }, 'junk'];
  it('lists valid rows only and fails closed to an error flag', async () => {
    const ok = await inviteService.list({ rpc: async () => ({ data: rows, error: null }) }, 'a1');
    expect(ok).toEqual({ ok: true, rows: [{ id: 'i1', createdAt: '2026-12-16T00:00:00Z', expiresAt: '2026-12-30T00:00:00Z', email: '', name: 'Meera', className: 'Clay', status: 'pending' }] });
    expect(await inviteService.list({ rpc: async () => ({ data: null, error: { message: 'x' } }) }, 'a1')).toEqual({ ok: false });
    expect(await inviteService.list(null, 'a1')).toEqual({ ok: false });
  });
  it('cancel calls revoke_coach_invite and reports a friendly failure', async () => {
    const calls: unknown[] = [];
    expect(await inviteService.revoke({ rpc: async (n, a) => { calls.push([n, a]); return { data: true, error: null }; } }, 'i1')).toEqual({ ok: true });
    expect(calls).toEqual([['revoke_coach_invite', { target_invite: 'i1' }]]);
    expect(await inviteService.revoke({ rpc: async () => ({ data: null, error: { message: 'x' } }) }, 'i1')).toMatchObject({ ok: false });
  });
});

describe('FB16-S4ui-04 change wording and notices', () => {
  it('describes each allowed field in plain words', () => {
    expect(describePatch('batch', { name: 'Clay B', room: 'Room 7', capacity: 12 })).toBe('class name to “Clay B”, room to “Room 7”, seats to 12');
    expect(describePatch('student', { name: 'Asha', age_years: 8 })).toBe('child name to “Asha”, age to 8');
    expect(describePatch('guardian_phone', { phone: '+910000000000' })).toBe('guardian phone to +910000000000');
    expect(describePatch('batch', {})).toBe('this item');
  });
  const base: Change = { id: 'c1', entity: 'batch', entityId: 'b1', action: 'update', patch: { room: 'R7' }, status: 'pending', createdAt: '2026-12-16T00:00:00Z', dueAt: '2026-12-17T00:00:00Z', exempt: false, mine: true, proposerName: 'Meera' };
  it('gives the coach a notice with a next action for every outcome, by time', () => {
    const before = new Date('2026-12-16T23:59:00Z'), after = new Date('2026-12-17T00:01:00Z');
    expect(noticeFor(base, 'coach', before).text).toMatch(/waiting for the owner/i);
    expect(noticeFor(base, 'coach', after).text).toMatch(/confirmed/i);
    expect(noticeFor({ ...base, status: 'rejected' }, 'coach', before).text).toMatch(/declined.*old value stays.*new request/i);
    expect(noticeFor({ ...base, status: 'superseded' }, 'coach', before).text).toMatch(/owner changed this first/i);
    expect(noticeFor({ ...base, exempt: true, entity: 'guardian_phone' }, 'coach', after).text).toMatch(/owner must confirm/i);
  });
  it('gives the owner a notice naming the deadline or that phone numbers need a manual answer', () => {
    const t = new Date('2026-12-16T10:00:00Z');
    expect(noticeFor({ ...base, mine: false }, 'owner', t).text).toMatch(/confirms by itself/i);
    expect(noticeFor({ ...base, mine: false, exempt: true, entity: 'guardian_phone' }, 'owner', t).text).toMatch(/needs your answer/i);
  });
  it('fetch reports failure instead of an empty list', async () => {
    expect(await changesService.fetch({ rpc: async () => ({ data: null, error: { message: 'x' } }) }, 'a1')).toEqual({ ok: false });
    expect(await changesService.fetch({ rpc: async () => ({ data: [], error: null }) }, 'a1')).toEqual({ ok: true, rows: [] });
    expect(await changesService.fetch(null, 'a1')).toEqual({ ok: false });
  });
});

describe('FB16-S4ui-11 teaching business profile label (CP-A7)', () => {
  it('the owner menu row for the own profile uses the label', () => { expect(MENU_ROWS.find(r => r.key === 'profile')!.subtitle).toBe(`Your ${SPACE_LABEL.toLowerCase()}`); });
});
