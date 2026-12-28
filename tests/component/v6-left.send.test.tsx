// @vitest-environment happy-dom
// The coach leaves between the tap and the message (P291's table in #891; P308, 25 Dec 2026): on the class sheets, Review, saved notes, Today and Enquiries. Fictional data.
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
const h = vi.hoisted(() => ({ calls: [] as string[], held: {} as Record<string, () => void>, hold: [] as string[], reply: {} as Record<string, unknown>, today: null as any, enquiries: [] as any[], drafts: [] as any[] }));
const answer = vi.hoisted(() => async (name: string, a: any) => {
  h.calls.push(name); if (h.hold.includes(name)) await new Promise<void>(done => { h.held[name] = done; }); if (h.reply[name] !== undefined) return h.reply[name];
  return { error: null, data: name === 'v6_child_spellings' ? { scripts: [], said: [] } : name === 'save_observation' ? { id: a.target_observation, status: 'recorded', revision: 1 } : name === 'queue_parent_feedback' ? a.selected_students : name === 'tell_class_families' || name === 'send_batch_announcement' ? [{ duplicate: false, recipients: 2, told: true }] : null };
});
vi.mock('../../src/auth/client', () => { const table = (rows: () => unknown[]) => { const q: any = new Proxy(() => q, { get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok({ data: rows(), error: null }) : () => q) }); return q; }; return { supabase: { rpc: answer, from: (name: string) => table(() => (name === 'voice_drafts' ? h.drafts : [])), auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, functions: { invoke: async () => ({}) } } }; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const academy = { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' };
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy }) }));
vi.mock('../../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
vi.mock('../../src/classes/service', async real => ({ ...await real<object>(), cancelClass: async () => { h.calls.push('cancel_class'); if (h.hold.includes('cancel_class')) await new Promise<void>(done => { h.held.cancel_class = done; }); } }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }], enrolments = kids.map(k => ({ id: `e-${k.id}`, student_id: k.id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null })), roster = { students: kids, batches: [{ id: 'b1', name: 'Clay' }], enrolments, pauses: [], contacts: [] };
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people: { roster, sessions: [], runs: [] }, failed: false, reload: () => {}, academy: 'a1', userId: 'u1', role: academy, timezone: 'Asia/Kolkata' }) }));
vi.mock('../../src/v6/today/useToday', () => ({ useToday: () => ({ view: { facts: { daysAway: 0 }, next: null }, rows: h.today, failed: false, reload: () => {}, later: () => {}, sure: async () => h.today, over: () => {} }) }));
vi.mock('../../src/v6/today/TodayBody', () => ({ TodayBody: (p: { onApprove: () => void }) => <button onClick={p.onApprove}>send all</button> }));
vi.mock('../../src/v6/coachType', async real => ({ ...await real<object>(), typeOfRows: () => null, guessOfRows: () => null, keepGuess: () => {}, keepType: () => {} }));
vi.mock('../../src/v6/growth/notifWaiting', () => ({ anythingWaits: () => false, loadWaiting: async () => ({}) }));
vi.mock('../../src/v6/parent/enquiries', async real => ({ ...await real<object>(), loadEnquiries: async () => h.enquiries, answered: async () => { h.calls.push('answered'); } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ShellContext } from '../../src/v6/shell/context';
import { seen } from '../../src/v6/shell/seen';
import { useSheets } from '../../src/v6/classes/DayActions';
import { ReviewScreen } from '../../src/v6/students/ReviewScreen';
import { feedbackForms } from '../../src/v6/students/forms';
import { emptyForm } from '../../src/v6/students/model';
import { TodayScreen } from '../../src/v6/today/TodayScreen';
import { Inbox } from '../../src/v6/parent/Inbox';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root, went: string[], toasts: string[];
const settle = async () => { for (let i = 0; i < 25; i++) await act(async () => { await Promise.resolve(); }); };
const shell = () => ({ route: 'today', params: {}, behind: true, back: () => {}, go: (r: string) => { went.push(r); }, tab: (r: string) => { went.push(r); }, replace: (r: string) => { went.push(r); }, toast: (m: string) => { toasts.push(m); }, hold: () => {}, leave: (f: () => void) => f(), earlier: () => {}, setWaiting: () => {}, waiting: false }) as never;
const draw = async (node: React.ReactNode) => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell()}>{node}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const buttons = () => Array.from(document.body.querySelectorAll('[role=button],button')) as HTMLElement[];
const tap = async (name: string) => { const b = buttons().find(e => e.getAttribute('aria-label') === name || e.textContent === name); expect(b, `${name} in ${buttons().map(x => x.textContent).join(' | ')}`).toBeTruthy(); await act(async () => { b!.click(); }); await settle(); };
const type = async (text: string) => { const f = document.body.querySelector('textarea,input') as HTMLTextAreaElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f), 'value')!.set!.call(f, text); f.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(); };
const free = async (name: string) => { h.hold = h.hold.filter(x => x !== name); expect(h.held[name], name).toBeTruthy(); await act(async () => { h.held[name](); }); await settle(); };
const count = (name: string) => h.calls.filter(c => c === name).length;
beforeEach(() => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; Object.assign(h, { calls: [], held: {}, hold: [], reply: {}, enquiries: [], drafts: [], today: null }); went = []; toasts = []; seen.forget(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

describe('the sheets of a class', () => {
  const session = { id: 'c1', batch_id: 'b1', academy_id: 'a1', status: 'scheduled', starts_at: '2099-01-05T10:30:00Z', ends_at: '2099-01-05T11:30:00Z', cancel_reason: null }, one = (id: string) => ({ id, batchId: 'b1', name: 'Clay', toFamilies: 'Clay', place: '', day: 'mon', date: '2099-01-05', hours: '4 – 5 PM', students: kids, session: { ...session, id }, begun: false, cancelled: false, over: false, running: false, startedAt: null, untold: false }) as never;
  const data = { rows: { timezone: 'Asia/Kolkata', batches: roster.batches, sessions: [], students: kids, enrolments, pauses: [], runs: [] }, now: new Date('2099-01-04T10:00:00Z'), today: '2099-01-04', failed: false, reload: () => {}, key: 'k', academyId: 'a1', userId: 'u1', timezone: 'Asia/Kolkata', manages: true, teaches: true } as never;
  function Host() { const s = useSheets(data); return <><button onClick={() => s.open('broadcast', one('c1'))}>message</button><button onClick={() => s.open('tell', { ...(one('c1') as object), cancelled: true, untold: true, session: { ...session, status: 'cancelled', cancel_reason: 'जस्टिन के लिए' } } as never)}>tell</button><button onClick={() => s.open('cancel', one('c1'))}>cancel</button><button onClick={() => s.open('broadcast', one('c2'))}>other</button>{s.sheet}</>; }
  it('a message is not sent after Not now while the answers about names are saved', async () => {
    h.hold = ['v6_ordinary_words']; await draw(<Host />); await tap('message'); await type('Bring paint for Aaravbhai.'); await tap('Approve and send'); await tap('No, not a child'); await tap('Approve and send'); expect(count('v6_ordinary_words')).toBe(1);
    await tap('Not now'); await free('v6_ordinary_words'); expect(count('send_batch_announcement')).toBe(0); expect(toasts).toEqual([]);
  });
  it('the server knows a name in the words that this phone could not read: the coach reads something they can do, not "take the name out" where nothing can be typed (QA-DEF-13797)', async () => {
    h.reply = { v6_child_spellings: { data: null, error: { code: '57014', message: 'x' } }, tell_class_families: { data: null, error: { code: '22023', message: 'A message to a class cannot name a child. Take the name out.' } } }; await draw(<Host />); await tap('tell'); await tap('Approve and send');
    expect(document.body.textContent).toContain('Tell them in your own words.'); expect(document.body.textContent).not.toContain('Take the name out.');
  });
  it('the same message goes when the sheet stays open', async () => { await draw(<Host />); await tap('message'); await type('Bring paint.'); await tap('Approve and send'); expect(count('send_batch_announcement')).toBe(1); });
  it('once the class is cancelled its families are told, also after Not now, and a sheet opened meanwhile stays open', async () => {
    h.hold = ['cancel_class']; await draw(<Host />); await tap('cancel'); await type('Rain today'); await tap('Cancel and tell parents'); expect(count('cancel_class')).toBe(1); await tap('Not now'); await tap('other'); await type('Half written');
    await free('cancel_class'); expect(count('tell_class_families')).toBe(1); expect((document.body.querySelector('textarea') as HTMLTextAreaElement | null)?.value).toBe('Half written');
  });
});
describe('Review', () => {
  const written = (text: string) => feedbackForms.keep('u1', 'a1', 'b1', { form: { ...emptyForm('k2'), mode: 'type', text }, offered: {} as never, openedFor: '' }), screen = <ReviewScreen params={{ from: 'form', batch: 'b1' } as never} />;
  it('a message from the form is not sent after Back while it was being saved, and the words are still there', async () => {
    written('Mira drew a tree.'); h.hold = ['save_observation']; await draw(screen); await tap('Approve and send'); await draw(null); await free('save_observation'); expect(count('queue_parent_feedback')).toBe(0); expect(feedbackForms.written('u1', 'a1', 'b1').form.text).toBe('Mira drew a tree.'); expect(toasts).toEqual([]);
  });
  it('it is sent when the coach stays', async () => { written('Mira drew a tree.'); await draw(screen); await tap('Approve and send'); expect(count('queue_parent_feedback')).toBe(1); });
  it('nobody knows whether it was sent, and the coach has left: that is said', async () => {
    written('Mira drew a tree.'); h.reply = { queue_parent_feedback: { data: null, error: { message: 'TypeError: Failed to fetch' } } }; h.hold = ['queue_parent_feedback']; await draw(screen); await tap('Approve and send'); await draw(null); await free('queue_parent_feedback');
    await vi.waitFor(() => expect(toasts.join()).toContain('We don’t know yet if this was sent.')); expect(count('queue_parent_feedback')).toBe(1);
  });
});
describe('Review of a draft', () => {
  it('words that were changed, approved and saved, but stopped by Back, are shown again: only those very words can go', async () => {
    h.drafts = [{ id: 'd1', academy_id: 'a1', voice_note_id: 'v1', created_at: '2026-12-25T10:00:00Z', voice_notes: { batch_id: 'b1' }, voice_draft_items: [{ id: 'i1', student_id: 'k2', text: 'Mira drew.', status: 'pending', scope: 'student', flag_category: null }] }]; const screen = <ReviewScreen params={{} as never} />;
    await draw(screen); await tap('Edit'); await type('Mira drew a tall tree.'); await tap('Done'); h.hold = ['save_observation']; await tap('Approve and send'); await draw(null); await free('save_observation'); expect(count('queue_parent_feedback')).toBe(0);
    await draw(screen); expect(document.body.textContent).toContain('Mira drew a tall tree.'); await tap('Approve and send'); expect(count('queue_parent_feedback')).toBe(1); expect(count('finish_voice_draft')).toBe(1);
  });
});
describe('a message a coach saved for the owner', () => {
  const note = { id: 'n1', batch_id: 'b1', note: 'Mira drew a tree.', revision: 1, audience: 'student', student_ids: ['k2'], coach_name: 'Asha' }, screen = <ReviewScreen params={{ saved: 'n1' } as never} />;
  it('refused for a name this phone could not read: that is said, and the word is shown once the spellings can be read (QA-DEF-13797)', async () => {
    const bad = { data: null, error: { code: '57014', message: 'x' } }; h.reply = { v6_waiting_for_owner: { data: [{ ...note, note: 'बल्लू के साथ खेला' }], error: null }, v6_child_spellings: bad, queue_parent_feedback: { data: null, error: { code: '22023', message: 'This note names another child' } } };
    await draw(screen); await tap('Approve and send'); expect(document.body.textContent).toContain('This message names a child it is not about'); expect(document.body.textContent).not.toContain('The words may have changed');
    h.reply.v6_child_spellings = { data: { scripts: ['devanagari'], said: [{ student: 'k1', script: 'devanagari', written: 'बल्लू' }] }, error: null }; await tap('Approve and send'); expect(document.body.textContent).toContain('About “बल्लू”');
  });
  it('is not sent after Back while it was being read again', async () => { h.reply = { v6_waiting_for_owner: { data: [note], error: null } }; await draw(screen); h.hold = ['v6_waiting_for_owner']; await tap('Approve and send'); await draw(null); await free('v6_waiting_for_owner'); expect(count('queue_parent_feedback')).toBe(0); });
});
describe('Today, Approve and send all', () => {
  beforeEach(() => { h.today = { drafts: [{ draftId: 'd1', batchId: 'b1', items: [{ id: 'i1', studentId: 'k2', name: null, text: 'Mira drew a tree.', scope: 'student', sendable: true }] }], draftKids: { b1: kids }, everyone: kids, forOwner: [], teach: {} }; });
  it('sends nothing and opens nothing when the coach left while the spellings were read', async () => { h.hold = ['v6_child_spellings']; await draw(<TodayScreen />); await tap('send all'); await draw(null); await free('v6_child_spellings'); expect(count('save_observation')).toBe(0); expect(went).toEqual([]); });
  it('sends nothing when the coach left while the first was being saved', async () => { h.hold = ['save_observation']; await draw(<TodayScreen />); await tap('send all'); await draw(null); await free('save_observation'); expect(count('queue_parent_feedback')).toBe(0); expect(toasts).toEqual([]); });
  it('sends when the spellings cannot be read and no name stands in other letters than the message (P284)', async () => { h.reply = { v6_child_spellings: { data: null, error: { code: '57014', message: 'x' } } }; await draw(<TodayScreen />); await tap('send all'); expect(count('queue_parent_feedback')).toBe(1); expect(went).toEqual(['sent']); });
  it('opens Review, which says why, when one does', async () => {
    h.reply = { v6_child_spellings: { data: null, error: { code: '57014', message: 'x' } } }; h.today.drafts[0].items[0].text = 'आज अच्छा गाया'; await draw(<TodayScreen />); await tap('send all'); expect(count('save_observation')).toBe(0); expect(went).toEqual(['review']);
    h.drafts = [{ id: 'd1', academy_id: 'a1', voice_note_id: 'v1', created_at: '2026-12-25T10:00:00Z', voice_notes: { batch_id: 'b1' }, voice_draft_items: [{ id: 'i1', student_id: 'k2', text: 'आज अच्छा गाया', status: 'pending', scope: 'student', flag_category: null }] }]; await draw(<ReviewScreen params={{} as never} />); expect(document.body.textContent).toContain('We could not check the children’s names in your language just now.');
  });
  it('sends when the coach stays', async () => { await draw(<TodayScreen />); await tap('send all'); expect(count('queue_parent_feedback')).toBe(1); expect(went).toEqual(['sent']); });
});
describe('Enquiries', () => {
  const row = { id: 'r1', child_name: 'Tara', guardian_phone: '9876500000', note: '', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Leela' };
  const copy = async () => { let copied!: () => void; vi.stubGlobal('navigator', { ...globalThis.navigator, onLine: true, clipboard: { writeText: () => new Promise<void>(done => { copied = done; }) } }); h.enquiries = [row]; await draw(<Inbox />); await tap('Reply to Leela'); await tap('Approve and copy'); return async () => { await act(async () => { copied(); }); await settle(); }; };
  it('is not marked as answered when the coach chose Not now while the browser was still asking about the copy', async () => { const done = await copy(); await tap('Not now'); await done(); expect(count('answered')).toBe(0); expect(toasts).toEqual([]); });
  it('is marked when the coach stays', async () => { const done = await copy(); await done(); expect(count('answered')).toBe(1); });
});
