// Coach Plus V6 invited coach: the pure rules and the request wrappers. Fictional data.
import { describe, expect, it, vi } from 'vitest';
import { badInviteText, classLine, classSummary, goBack, goNext, screenFor, VERIFY_BY_CODE } from '../src/v6/invited/flow';
import { createLibrary } from '../src/library';
import { invitedStart } from '../src/v6/invited/start';
import { invitedService } from '../src/v6/invited/service';
import { captureCoachInvite, forgetCoachInvite, peekCoachInvite, rememberInvitedBuild } from '../src/spaces/inviteCapture';
import { forgetInviteOnSignOut } from '../src/spaces/inviteSignOut';

const TOKEN = 'a'.repeat(64);
describe('a shared phone: signing out takes the invite with it', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  it('the link and the Building note are both forgotten on sign-out, and on nothing else', () => {
    vi.stubGlobal('localStorage', mem()); let tell: (event: string) => void = () => undefined;
    try {
      forgetInviteOnSignOut({ onAuthStateChange: fn => { tell = fn; return null; } });
      captureCoachInvite({ location: { search: `?coach_invite=${TOKEN}`, pathname: '/', hash: '' }, replaceUrl: () => undefined }); rememberInvitedBuild();
      for (const e of ['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED']) tell(e);
      expect(peekCoachInvite()).toBe(TOKEN);
      tell('SIGNED_OUT');
      expect(peekCoachInvite()).toBeNull(); expect(invitedStart()).toBeNull();
    } finally { vi.unstubAllGlobals(); }
  });
});
const t = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }).text;
const client = (data: unknown, error: unknown = null) => ({ rpc: vi.fn(async () => ({ data, error })) });

describe('the invited path (OD-5: no text-message code)', () => {
  it('the switch is off, so the code screen is never shown', () => {
    expect(VERIFY_BY_CODE).toBe(false);
    expect(screenFor('verify')).toBe('role');
    expect(goNext('invite')).toBe('role');
    expect(goBack('role')).toBe('invite');
  });
  it('with the switch on the code screen sits between invitation and role', () => {
    expect(screenFor('verify', true)).toBe('verify');
    expect(goNext('invite', true)).toBe('verify');
    expect(goNext('verify', true)).toBe('role');
    expect(goBack('role', true)).toBe('verify');
  });
  it('the order is invitation, role, profile, classes, done; a saved step reopens on its own screen', () => {
    expect([goNext('role'), goNext('profile'), goNext('classes')]).toEqual(['profile', 'classes', 'done']);
    expect([screenFor('role'), screenFor('profile'), screenFor('classes'), screenFor('done')]).toEqual(['role', 'profile', 'classes', 'done']);
  });
});
describe('what the classes screen says', () => {
  const b = { name: 'Beginners', days: [1, 3, 5], sessions: 3, ageMin: 5, ageMax: 7 };
  it('days and ages as V6 writes them', () => {
    expect(classLine(b, t)).toBe('Mon · Wed · Fri · Ages 5–7');
    expect(classLine({ ...b, ageMin: 11, ageMax: 11 }, t)).toBe('Mon · Wed · Fri · Age 11');
  });
  it('NEGATIVE: nothing is invented when there are no students or no sessions this week', () => {
    expect(classLine({ ...b, ageMin: null, ageMax: null }, t)).toBe('Mon · Wed · Fri');
    expect(classLine({ ...b, days: [], ageMin: null, ageMax: null }, t)).toBe('No sessions this week');
  });
  it('totals come from the classes themselves', () => {
    expect(classSummary([b, { ...b, sessions: 6 }], t)).toBe('9 sessions a week · 2 classes');
    expect(classSummary([{ ...b, sessions: 1 }], t)).toBe('1 session a week · 1 class');
  });
});
describe('bad invites each get their own calm message', () => {
  it('expired, used, revoked, wrong and offline are all different', () => {
    const all = (['expired', 'used', 'revoked', 'wrong', 'offline'] as const).map(w => badInviteText(w, t));
    expect(new Set(all).size).toBe(5);
    for (const line of all) expect(line).not.toMatch(/error|invalid|denied/i);
  });
});
describe('request wrappers trust nothing', () => {
  it('a valid answer is read by shape', async () => {
    const r = await invitedService.state(client({ status: 'valid', academy_name: ' Fictional  Studio ', owner_name: 'Meera', class_name: null, subject: 'football' }), TOKEN);
    expect(r).toEqual({ status: 'valid', academy: 'Fictional Studio', owner: 'Meera', subject: 'football', step: null, suggestedName: '' });
  });
  it('NEGATIVE: a bad token sends nothing; a bad status carries no academy; an odd answer or failure is offline', async () => {
    const c = client({ status: 'valid', academy_name: 'X' });
    expect((await invitedService.state(c, 'short')).status).toBe('wrong'); expect(c.rpc).not.toHaveBeenCalled();
    expect(await invitedService.state(client({ status: 'expired', academy_name: 'Leak' }), TOKEN)).toEqual({ status: 'expired' });
    expect(await invitedService.state(client({ status: 'valid' }), TOKEN)).toEqual({ status: 'offline' });
    expect(await invitedService.state(client(null, { message: 'x' }), TOKEN)).toEqual({ status: 'offline' });
  });
  it('accept returns the saved step, or says it failed', async () => {
    expect(await invitedService.accept(client({ step: 'profile' }), TOKEN)).toBe('profile');
    expect(await invitedService.accept(client(null, { code: '42501' }), TOKEN)).toBeNull();
    expect(await invitedService.accept(client({ step: 'fees' }), TOKEN)).toBeNull();
  });
  it('classes drop rows without a name', async () => {
    expect(await invitedService.classes(client([{ name: 'Beginners', days: [3, 1, 9], sessions: 2, age_min: 5, age_max: 7 }, { days: [] }]), TOKEN)).toEqual([{ name: 'Beginners', days: [3, 1], sessions: 2, ageMin: 5, ageMax: 7 }]);
    expect(await invitedService.classes(client(null, { message: 'x' }), TOKEN)).toBeNull();
  });
});
describe('the invite survives closing the browser', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  const open = () => captureCoachInvite({ location: { search: `?coach_invite=${TOKEN}`, pathname: '/', hash: '' }, replaceUrl: () => undefined });
  it('V6 keeps the link on the device until it is answered; with V6 off it stays in the tab', () => {
    const local = mem(), session = mem();
    vi.stubGlobal('localStorage', local); vi.stubGlobal('sessionStorage', session);
    try {
      open(); expect(local.getItem('parentplus.coach-invite')).toBe(TOKEN); expect(peekCoachInvite()).toBe(TOKEN);
      forgetCoachInvite(); expect(peekCoachInvite()).toBeNull();
      vi.stubEnv('EXPO_PUBLIC_COACH_V6', 'off');
      open(); expect(session.getItem('parentplus.coach-invite')).toBe(TOKEN); expect(local.getItem('parentplus.coach-invite')).toBeNull();
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
  });
});
describe('what the shell is asked to open first', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  it('a waiting invite opens the invitation; a just-finished coach goes on to Building your space, once; otherwise nothing', () => {
    vi.stubGlobal('localStorage', mem());
    try {
      expect(invitedStart()).toBeNull();
      captureCoachInvite({ location: { search: `?coach_invite=${TOKEN}`, pathname: '/', hash: '' }, replaceUrl: () => undefined });
      expect(invitedStart()).toBe('a_invite');
      forgetCoachInvite(); rememberInvitedBuild();
      expect(invitedStart()).toBe('build'); expect(invitedStart()).toBeNull();
    } finally { vi.unstubAllGlobals(); }
  });
});
