// @vitest-environment happy-dom
// QA-DEF-15164: a coach signs out in one tab. Another tab that shows the same sign-in leaves too, so that no video stays in memory and no camera goes on; a tab with a sign-in of its own goes on. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => {
  const session = { user: { id: 'ana', email_confirmed_at: '2026-12-01T00:00:00Z' }, access_token: 't' };
  const chain: any = { select: () => chain, eq: () => chain, abortSignal: () => chain, maybeSingle: async () => ({ data: null, error: null }), limit: () => chain, order: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const state = { cb: null as null | ((e: string, s: unknown) => void), answer: { data: { session: session as unknown }, error: null as unknown } };
  const auth = { onAuthStateChange: (cb: (e: string, s: unknown) => void) => { state.cb = cb; return { data: { subscription: { unsubscribe: () => {} } } }; }, getSession: async () => state.answer, getUser: async () => ({ data: { user: session.user }, error: null }), signOut: vi.fn(async (): Promise<{ error: null; told?: Promise<boolean> }> => { state.cb?.('SIGNED_OUT', null); return { error: null }; }), startAutoRefresh: () => {}, stopAutoRefresh: () => {} };
  return { session, state, auth, place: vi.fn(async () => undefined), arrive: vi.fn(), saving: () => {}, emptied: null as null | Promise<unknown>, reopen: vi.fn(), client: { auth, from: () => chain, rpc: async () => ({ data: null, error: null }) } };
});
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: fake.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/v6/outbox/signOut', () => ({ removeNames: async () => fake.emptied, removeUnsentWork: async () => [], hasUnsentWork: async () => false }));
vi.mock('../../src/v6/week/kept', () => ({ forgetKeptWeek: async () => undefined }));
vi.mock('../../src/v6/record/store/here', () => ({ onThisPhone: { sweep: async () => null, arrive: fake.arrive } }));
vi.mock('../../src/auth/linkKey', async real => ({ ...(await real() as object), setPasswordWithKey: async () => { fake.saving(); }, endSessionsWithKey: async () => true }));
vi.mock('../../src/onboarding/location', async real => ({ ...(await real() as object), clearPendingLocation: fake.place }));
vi.mock('../../src/auth/reopen', () => ({ reopen: fake.reopen }));
import { AuthProvider, useAuth } from '../../src/auth/AuthProvider';
import { reportSignInChanged } from '../../src/auth/sessionSignals';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
class Channel { static all = new Set<Channel>(); static sent: unknown[] = []; onmessage: ((e: { data: unknown }) => void) | null = null; constructor(readonly name: string) { Channel.all.add(this); } postMessage(data: unknown) { Channel.sent.push(data); } close() { Channel.all.delete(this); } }
let host: HTMLDivElement, root: Root; let auth: ReturnType<typeof useAuth>; const Who = () => { auth = useAuth(); return <p>{auth.session?.user.id ?? 'nobody'}</p>; }, text = () => host.textContent, stored = (session: unknown, error: unknown = null) => { fake.state.answer = { data: { session }, error }; };
const flush = async () => { for (let i = 0; i < 20; i++) await act(async () => { await Promise.resolve(); }); }, told = async () => { await act(async () => { Channel.all.forEach(c => c.onmessage?.({ data: 'left' })); }); await flush(); };
beforeEach(async () => { vi.stubGlobal('BroadcastChannel', Channel); Channel.all.clear(); Channel.sent = []; vi.clearAllMocks(); stored(fake.session); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => { root.render(<FeedbackProvider><AuthProvider><Who /></AuthProvider></FeedbackProvider>); }); await flush(); expect(text()).toContain('ana'); });
afterEach(() => { act(() => root.unmount()); host.remove(); expect(Channel.all.size).toBe(0); vi.unstubAllGlobals(); });

const kept = async () => { await act(async () => { reportSignInChanged(); }); await flush(); }, ben = { ...fake.session, user: { ...fake.session.user, id: 'ben' } };
it('S5-A4-09: the message came before the browser showed the new sign-in here: told by the browser itself, this tab looks again and lets go', async () => { await told(); expect(text()).toContain('ana'); stored(ben); await kept(); expect(text()).toContain('nobody'); await new Promise(r => setTimeout(r, 5)); expect(fake.reopen).toHaveBeenCalledTimes(1); expect(fake.auth.signOut).not.toHaveBeenCalled(); });
it('S5-A4-09: told by the browser while this tab is still looking: it looks once more', async () => {
  let answer = (_: unknown) => {}; const before = fake.auth.getSession; fake.auth.getSession = () => new Promise(ok => { answer = ok as never; }); await told(); fake.auth.getSession = before; stored(ben); await kept(); expect(text()).toContain('ana');
  await act(async () => { answer({ data: { session: fake.session }, error: null }); }); await flush(); expect(text()).toContain('nobody'); await new Promise(r => setTimeout(r, 5)); expect(fake.reopen).toHaveBeenCalledTimes(1);
});
it('S5-A4-09: told twice of the same change, it opens again once: two at the same moment made the browser give the page up', async () => {
  const answers: ((v: unknown) => void)[] = [], before = fake.auth.getSession; fake.auth.getSession = () => new Promise(ok => { answers.push(ok as never); }); await act(async () => { reportSignInChanged(); reportSignInChanged(); });
  await act(async () => { while (answers.length) { answers.shift()!({ data: { session: ben }, error: null }); for (let i = 0; i < 5; i++) await Promise.resolve(); } }); await flush(); fake.auth.getSession = before; await new Promise(r => setTimeout(r, 5)); expect(text()).toContain('nobody'); expect(fake.reopen).toHaveBeenCalledTimes(1);
});
it('signed out elsewhere and no sign-in is left: this tab signs out too', async () => { stored(null); await told(); expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: 'local' }); expect(text()).toContain('nobody'); });
it('this tab has its own sign-in of the same coach: it goes on, and may keep sounds again', async () => { await told(); expect(fake.auth.signOut).not.toHaveBeenCalled(); expect(text()).toContain('ana'); expect(fake.arrive).toHaveBeenCalledWith('ana'); });
it('another coach has signed in meanwhile: this tab lets go at once and opens again, and their sign-in is not touched', async () => { stored({ ...fake.session, user: { ...fake.session.user, id: 'ben' } }); await told(); expect(text()).toContain('nobody'); await new Promise(r => setTimeout(r, 5)); expect(fake.reopen).toHaveBeenCalledTimes(1); expect(fake.auth.signOut).not.toHaveBeenCalled(); });
it('QA-DEF-15034: a reset link is open here and a new password is due: whoever signs in or out elsewhere, this page stays with its link, told or come back to', async () => {
  await act(async () => { fake.state.cb!('PASSWORD_RECOVERY', fake.session); }); await flush();
  for (const now of [{ ...fake.session, user: { ...fake.session.user, id: 'ben' } }, null]) { stored(now); await told(); await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await flush(); await new Promise(r => setTimeout(r, 5)); expect(text()).toContain('ana'); expect(fake.reopen).not.toHaveBeenCalled(); expect(fake.auth.signOut).not.toHaveBeenCalled(); }
});
for (const [how, end] of [['saved', () => auth.saveNewPassword('fictional-1')], ['cancelled', () => auth.logout({ keepDrafts: true })]] as const) it(`QA-DEF-15034: the link's password is ${how} while somebody else is signed in: their page stands there, and neither a message nor coming back opens it again`, async () => {
  const ben = { ...fake.session, user: { ...fake.session.user, id: 'ben' } }; await act(async () => { fake.state.cb!('PASSWORD_RECOVERY', fake.session); }); await flush(); stored(ben); await act(async () => { await end(); }); if (how === 'saved') await act(async () => { auth.finishRecovery(); }); await flush(); expect(text()).toContain('ben');
  await told(); await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await flush(); await new Promise(r => setTimeout(r, 5)); expect(text()).toContain('ben'); expect(fake.reopen).not.toHaveBeenCalled(); expect(fake.auth.signOut).not.toHaveBeenCalled(); expect(fake.arrive).toHaveBeenLastCalledWith('ben');
  stored(null); await told(); expect(fake.auth.signOut).toHaveBeenCalledTimes(1); // the rule of before holds for them
});
for (const [how, end] of [['saved', () => auth.saveNewPassword('fictional-1')], ['cancelled', () => auth.logout({ keepDrafts: true })]] as const) it(`QA-DEF-15035: the link's password is ${how} after the sign-in was ended elsewhere: this tab is signed out, without a failure`, async () => {
  await act(async () => { fake.state.cb!('PASSWORD_RECOVERY', fake.session); }); await flush(); stored(null); let said: unknown; await act(async () => { said = await end(); }); expect(said).toEqual(how === 'saved' ? { othersEnded: true, otherAccount: false, signedOut: true } : null);
  if (how === 'saved') await act(async () => { auth.finishRecovery(); }); await flush(); expect(text()).toContain('nobody'); expect(auth.recovery).toBe(false); expect(auth.error).toBe('');
});
it('QA-DEF-15035: letting go clears what any sign-out clears in this tab: the place of a set-up, the child and the journey of a parent', async () => {
  await act(async () => { fake.state.cb!('PASSWORD_RECOVERY', fake.session); }); await flush(); sessionStorage.setItem('parentplus.family-child.v1', 'x'); stored(null); expect(fake.place).not.toHaveBeenCalled(); await act(async () => { await auth.saveNewPassword('fictional-1'); auth.finishRecovery(); }); await flush(); expect(fake.place).toHaveBeenCalledTimes(1); expect(sessionStorage.getItem('parentplus.family-child.v1')).toBeNull();
});
it('QA-DEF-15035: somebody signs in elsewhere while the password is being saved: this tab is theirs, not the sign-in page', async () => {
  await act(async () => { fake.state.cb!('PASSWORD_RECOVERY', fake.session); }); await flush(); stored(null); fake.saving = () => stored({ ...fake.session, user: { ...fake.session.user, id: 'ben' } }); let said: unknown; await act(async () => { said = await auth.saveNewPassword('fictional-1'); auth.finishRecovery(); }); fake.saving = () => {}; await flush(); expect(text()).toContain('ben'); expect(said).toEqual({ othersEnded: true, otherAccount: true });
});
it('QA-DEF-15035: the stored sign-in cannot be read just now: saving keeps this tab signed in, as before', async () => { await act(async () => { fake.state.cb!('PASSWORD_RECOVERY', fake.session); }); await flush(); stored(null, { name: 'AuthRetryableFetchError' }); await act(async () => { await auth.saveNewPassword('fictional-1'); auth.finishRecovery(); }); await flush(); expect(text()).toContain('ana'); });
it('the sign-in cannot be read, for example without a connection: nothing changes', async () => { stored(null, { name: 'AuthRetryableFetchError' }); await told(); expect(fake.auth.signOut).not.toHaveBeenCalled(); expect(text()).toContain('ana'); });
it('coming back to a tab that heard nothing finds it out', async () => { stored(null); await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await flush(); expect(text()).toContain('nobody'); });
it('however the session ends here, the other tabs are told at once, and again when the phone is emptied: a tab that goes on then counts as come after that; nothing about the coach is in it', async () => {
  let done = () => {}; fake.emptied = new Promise<void>(ok => { done = ok; }); await act(async () => { fake.state.cb!('SIGNED_OUT', null); }); await flush(); expect(Channel.sent).toEqual(['left']); done(); await flush(); expect(Channel.sent).toEqual(['left', 'left']); fake.emptied = null;
});
it('a phone that could not be emptied: they are told again all the same', async () => { fake.emptied = Promise.reject(new Error('busy')); fake.emptied.catch(() => undefined); await act(async () => { fake.state.cb!('SIGNED_OUT', null); }); await flush(); expect(Channel.sent).toEqual(['left', 'left']); fake.emptied = null; });
it('S5-A4-09: another coach signs in here: the other tabs are told, so that none beside it goes on as the coach before; a renewed sign-in of the same coach tells nobody', async () => {
  await act(async () => { fake.state.cb!('SIGNED_IN', fake.session); fake.state.cb!('TOKEN_REFRESHED', fake.session); }); await flush(); expect(Channel.sent).toEqual([]);
  await act(async () => { fake.state.cb!('SIGNED_IN', { ...fake.session, user: { ...fake.session.user, id: 'ben' } }); }); await flush(); expect(Channel.sent).toEqual(['came']);
});
it('S5-A4-10: the coach signs out while this tab is just renewing the same sign-in, which so comes back: when the server has ended it, this tab asks the server and leaves', async () => {
  await act(async () => { await auth.logout(); }); await flush(); expect(Channel.sent.filter(x => x === 'ended')).toHaveLength(1);
});
for (const [answer, end] of [['it has ended', 'nobody'], ['nobody can say, there is no connection', 'ana']] as const) it(`S5-A4-10: told that a sign-in was ended, and the server says: ${answer}`, async () => {
  const before = fake.auth.getUser; fake.auth.getUser = async () => ({ data: { user: null }, error: end === 'nobody' ? { status: 403 } : { status: 0, name: 'AuthRetryableFetchError' } }) as never;
  await act(async () => { Channel.all.forEach(c => c.onmessage?.({ data: 'ended' })); }); await flush(); fake.auth.getUser = before; expect(text()).toContain(end);
});
it('S5-A4-13: the server takes long to answer a sign-out: the coach is out at once, the other tabs are sent to the server only when it has ended it, and who signs in here meanwhile stays', async () => {
  let answer = (_: boolean) => {}; fake.auth.signOut.mockImplementationOnce(async () => { fake.state.cb?.('SIGNED_OUT', null); return { error: null, told: new Promise<boolean>(ok => { answer = ok; }) }; });
  let done = false; await act(async () => { void auth.logout().then(() => { done = true; }); }); await flush(); expect(done).toBe(true); expect(text()).toContain('nobody'); expect(Channel.sent).not.toContain('ended');
  await act(async () => { fake.state.cb!('SIGNED_IN', { ...fake.session, user: { ...fake.session.user, id: 'ben' } }); }); await act(async () => { answer(true); }); await flush(); expect(Channel.sent).toContain('ended'); expect(text()).toContain('ben'); expect(auth.error).toBe('');
});
for (const everywhere of [true, false]) it(`S5-A4-13: the server did not hear a sign-out of ${everywhere ? 'all devices: the coach is out here, and is told that the others may not be' : 'this device: nothing to say, they are out'}`, async () => {
  fake.auth.signOut.mockImplementationOnce(async () => { fake.state.cb?.('SIGNED_OUT', null); return { error: null, told: Promise.resolve(false) }; });
  await act(async () => { await auth.logout({ everywhere }); }); await flush(); expect(text()).toContain('nobody'); expect(Channel.sent).not.toContain('ended'); if (everywhere) expect(auth.error).toMatch(/other devices may still be signed in/); else expect(auth.error).toBe('');
});
