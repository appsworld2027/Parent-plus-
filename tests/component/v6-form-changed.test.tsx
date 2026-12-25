// @vitest-environment happy-dom
// QA-DEF-14950, 14956: the feedback form after a lost answer, on the screen: the coach reads what is known and decides (P309's ruling; P312). Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => ({ calls: [] as { name: string; a: any }[], note: null as any, gone: false, unread: false, lose: false, drafts: [] as any[], n: 0, role: 'owner', ask: null as any, finish: null as any, back: null as any }));
vi.mock('../../src/auth/client', () => {
  const table = (rows: () => { data: unknown; error: unknown }) => { const q: any = new Proxy(() => q, { get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok(rows()) : () => q) }); return q; }, bad = { data: null, error: { message: 'TypeError: Failed to fetch' } };
  return { supabase: { auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, functions: { invoke: async () => ({}) },
    from: (name: string) => table(() => name === 'voice_drafts' ? { data: h.drafts, error: null } : h.unread ? bad : { data: name === 'observations' ? h.note && { revision: h.note.revision } : name === 'parent_feedback_handoffs' && h.gone ? [{ id: 'x' }] : [], error: null }),
    rpc: async (name: string, a: any) => { h.calls.push({ name, a });
      if (name === 'save_observation') { if (h.note?.id === a.target_observation && h.note.text !== a.note_text && h.note.revision !== a.expected_revision) return { data: null, error: { code: 'P0409', message: 'Observation changed; reload' } }; h.note = { id: a.target_observation, text: a.note_text, revision: (h.note?.id === a.target_observation ? h.note.revision : 0) + 1 }; return { error: null, data: { id: a.target_observation, status: 'recorded', revision: h.note.revision } }; }
      if (name === 'queue_parent_feedback') return h.lose ? bad : { error: null, data: a.selected_students };
      if (name === 'v6_ask_owner' && h.ask) return h.ask; if (name === 'v6_given_back' && h.back) return h.back; if (name === 'finish_voice_draft' && h.finish) return h.finish;
      return { error: null, data: name === 'v6_child_spellings' ? { scripts: [], said: [] } : null }; } } };
});
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const academy = { id: 'a1', get role() { return h.role; }, timezone: 'Asia/Kolkata' };
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy }) }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }], enrolments = kids.map(k => ({ id: `e-${k.id}`, student_id: k.id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null })), roster = { students: kids, batches: [{ id: 'b1', name: 'Clay' }], enrolments, pauses: [], contacts: [] };
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people: { roster, sessions: [], runs: [] }, failed: false, reload: () => {}, academy: 'a1', userId: 'u1', role: academy, timezone: 'Asia/Kolkata' }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => `new-${++h.n}` }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ShellContext } from '../../src/v6/shell/context';
import { seen } from '../../src/v6/shell/seen';
import { ReviewScreen } from '../../src/v6/students/ReviewScreen';
import { feedbackForms } from '../../src/v6/students/forms';
import { emptyForm } from '../../src/v6/students/model';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root, went: string[];
const settle = async () => { for (let i = 0; i < 30; i++) await act(async () => { await Promise.resolve(); }); };
const shell = () => ({ route: 'review', params: {}, behind: true, back: () => {}, go: () => {}, tab: () => {}, replace: (r: string) => { went.push(r); }, toast: () => {}, hold: () => {}, leave: (f: () => void) => f(), earlier: () => {}, setWaiting: () => {}, waiting: false }) as never;
const draw = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell()}>{node}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const button = (name: string) => (Array.from(host.querySelectorAll('[role=button],button')) as HTMLElement[]).find(b => b.getAttribute('aria-label') === name || b.textContent === name);
const tap = async (name: string) => { expect(button(name), `${name} in ${host.textContent}`).toBeTruthy(); await act(async () => { button(name)!.click(); }); await settle(); };
const write = async (text: string) => { const w = feedbackForms.written('u1', 'a1', 'b1'); feedbackForms.keep('u1', 'a1', 'b1', { ...w, form: { ...emptyForm('k2'), mode: 'type', text }, offered: {} as never }); await draw(null); await draw(<ReviewScreen params={{ from: 'form', batch: 'b1' } as never} />); };
const of = (name: string) => h.calls.filter(c => c.name === name).map(c => c.a);
beforeEach(() => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; Object.assign(h, { calls: [], note: null, gone: false, unread: false, lose: false, drafts: [], n: 0, role: 'owner', ask: null, finish: null, back: null }); went = []; seen.forget(); feedbackForms.forget('u1', 'a1', 'b1'); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
const lostFirst = async () => { await write('Mira drew a tree.'); h.lose = true; await tap('Approve and send'); await vi.waitFor(() => expect(host.textContent).toContain('We don’t know yet if this was sent.')); await settle(); expect(host.textContent).not.toContain('Nothing is sent yet'); h.lose = false; };
const WENT = 'Your first message has already gone: to parents, or kept for those who are not connected yet. You can send the new words too, as a correction.', UNKNOWN = 'We can’t check right now whether your first message was sent. Try again in a moment, or approve the new words anyway: parents may then get both.';

it('it had gone: the coach reads that, and sends the new words as a correction', async () => {
  await lostFirst(); h.gone = true; await write('Mira drew a tall tree.'); expect(button('Approve as a correction')).toBeUndefined(); const before = of('queue_parent_feedback').length; await tap('Approve and send'); expect(host.textContent).toContain(WENT); expect(host.textContent).not.toContain('Nothing is sent yet'); expect(of('queue_parent_feedback')).toHaveLength(before);
  expect(button('Approve and send')).toBeUndefined(); h.gone = false; await tap('Approve as a correction'); const ids = of('queue_parent_feedback').map(a => a.target_request); expect(ids).toHaveLength(before + 1); expect(ids.at(-1)).not.toBe(ids[0]); expect(went).toEqual(['sent']);
});
it('it had not: the new words go over the first, without a question', async () => { await lostFirst(); await write('Mira drew a tall tree.'); await tap('Approve and send'); expect(new Set(of('queue_parent_feedback').map(a => a.target_request)).size).toBe(1); expect(of('queue_parent_feedback').at(-1).expected_revision).toBe(2); expect(went).toEqual(['sent']); });
it('nobody knows: the coach decides', async () => {
  await lostFirst(); h.unread = true; await write('Mira drew a tall tree.'); const before = of('queue_parent_feedback').length; await tap('Approve and send'); expect(host.textContent).toContain(UNKNOWN); expect(button('Approve and send')).toBeTruthy(); expect(of('queue_parent_feedback')).toHaveLength(before); await tap('Approve anyway'); expect(of('queue_parent_feedback')).toHaveLength(before + 1); expect(went).toEqual(['sent']);
});
it('a draft: a message left out because its first words have gone does not read "Not sent" (QA-DEF-14956)', async () => {
  const item = (id: string, student_id: string, text: string) => ({ id, student_id, text, status: 'pending', scope: 'student', flag_category: null }); h.drafts = [{ id: 'd1', academy_id: 'a1', voice_note_id: 'v1', created_at: '2026-12-25T10:00:00Z', voice_notes: { batch_id: 'b1' }, voice_draft_items: [item('i1', 'k2', 'Mira drew.'), item('i2', 'k1', 'Aarav sang.')] }];
  h.note = { id: 'i1', text: 'Mira drew once.', revision: 1 }; h.gone = true; await draw(<ReviewScreen params={{} as never} />); await tap('Approve and send'); expect(host.textContent).toContain('The message about Mira Sen: Your first message has already gone'); expect(host.textContent).toContain('“Don’t send this one”'); expect(host.textContent).not.toContain('Nothing is sent yet'); await tap('Edit'); await tap('Don’t send this one');
  expect(host.textContent).toContain('Already gone, with the words you approved first.'); expect(host.textContent).not.toContain('Not sent. Tap to bring it back.');
});
it('where nothing can have gone, "Nothing is sent yet" stays (QA-DEF-14912)', async () => { await write('Aarav was kind.'); expect(host.textContent).toContain('Nothing is sent yet'); await tap('Approve and send'); expect(host.textContent).toContain('names another child'); expect(host.textContent).toContain('Nothing is sent yet'); });
const LOST = { data: null, error: { message: 'TypeError: Failed to fetch' } }, NO = { data: null, error: { code: '42501', message: 'Feedback unavailable' } }, OWNER = 'We don’t know yet if your academy’s owner sees this. Tap Approve and save for the owner again; nothing is saved twice.';
const waiting = () => { h.drafts = [{ id: 'd1', academy_id: 'a1', voice_note_id: 'v1', created_at: '2026-12-25T10:00:00Z', voice_notes: { batch_id: 'b1' }, voice_draft_items: [{ id: 'i1', student_id: 'k2', text: 'Mira drew.', status: 'pending', scope: 'student', flag_category: null }] }]; return draw(<ReviewScreen params={{} as never} />); };
for (const [from, start] of [['the form', () => write('Mira drew a tree.')], ['a voice note', waiting]] as const) it(`an invited coach, ${from}: the request to the owner got no answer, or a no; nothing about parents is said (QA-DEF-14914)`, async () => {
  h.role = 'coach'; h.ask = LOST; await start(); await tap('Approve and save for the owner'); expect(host.textContent).toContain(OWNER); expect(host.textContent).not.toContain('Could not send to parents');
  h.ask = NO; await tap('Approve and save for the owner'); expect(host.textContent).toContain('This could not be saved for the owner. Try again; nothing is saved twice.'); h.ask = null;
  // The owner has been asked; only whether they gave it back before cannot be read (QA-DEF-14964).
  for (const back of [LOST, { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } }]) { h.back = back; await tap('Approve and save for the owner'); expect(host.textContent).toContain(OWNER); }
  h.back = null; await tap('Approve and save for the owner'); expect(host.textContent).toContain('It waits for your academy’s owner.');
});
it('an invited coach, a voice note: it waits for the owner, only the draft could not be closed', async () => { h.role = 'coach'; h.finish = LOST; await waiting(); await tap('Approve and save for the owner'); expect(host.textContent).toContain('It is saved for the owner, but the draft could not be closed. Tap Approve and save for the owner again; nothing is saved twice.'); });
