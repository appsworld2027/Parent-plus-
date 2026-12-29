// @vitest-environment happy-dom
// QA-DEF-15062, 29 Dec 2026: Feedback opened for a child is about that child, also when another one was chosen in it before; on the way back the chosen one stays. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => { const q: any = new Proxy(() => q, { get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok({ data: [], error: null }) : () => q) }); return { supabase: { rpc: async () => ({ data: [], error: null }), from: () => q, auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, functions: { invoke: async () => ({}) } } }; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const academy = { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' };
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy }) }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }, { id: 'k3', name: 'Aarav Shah' }], enrolments = kids.map(k => ({ id: `e-${k.id}`, student_id: k.id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }));
const people = { roster: { students: kids, batches: [{ id: 'b1', name: 'Clay' }], enrolments, pauses: [], contacts: [] }, sessions: [], runs: [], teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] } };
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people, failed: false, reload: () => {}, academy: 'a1', userId: 'u1', role: academy, timezone: 'Asia/Kolkata' }) }));
const memory = vi.hoisted(() => ({ rows: [] as unknown[] }));
vi.mock('../../src/v6/memory/service', async real => ({ ...await real<object>(), loadClasses: async () => memory.rows, loadKnown: async () => kids }));
const reviewed = { session_id: 's1', batch_id: 'b1', class_name: 'Clay', starts_at: '2026-12-23T10:30:00Z', ends_at: '2026-12-23T11:30:00Z', cancelled: false, coach_id: 'u1', coach_name: 'Asha', mine: true, reflections: [], done: [], review: { id: 'r1', revision: 1, mode: 'text', seconds: null, aim: null, pace: null, topic: null, course: null, course_month: null, course_week: null, lesson: null, saved_at: '2026-12-23T12:00:00Z' },
  notes: [{ id: 'n1', section: 'student', student: 'k1', student_name: 'Aarav', activity_key: null, activity_name: null, worked: null, body: 'Calm today', source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null, created_at: '2026-12-23T12:00:00Z', skills: [] }] };
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ShellContext } from '../../src/v6/shell/context';
import { FeedbackScreen } from '../../src/v6/students/FeedbackScreen';
import { feedbackForms } from '../../src/v6/students/forms';
import { seen } from '../../src/v6/shell/seen';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement, root: Root;
const shell = { route: 'feedback', params: {}, behind: true, back: () => {}, go: () => {}, to: () => {}, tab: () => {}, replace: () => {}, toast: () => {}, hold: () => {}, leave: (f: () => void) => f(), earlier: () => {}, record: () => {}, review: () => {}, setWaiting: () => {}, waiting: false } as never;
const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await new Promise(r => setTimeout(r, 5)); }); };
const show = async (params: Record<string, string> | null) => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell}>{params && <FeedbackScreen params={params} />}</ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const chip = (name: string) => (Array.from(document.body.querySelectorAll('[role=button],button')) as HTMLElement[]).find(b => b.getAttribute('aria-label')?.startsWith(name) || b.textContent?.startsWith(name));
const tap = async (name: string) => { const b = chip(name); expect(b, `${name} in ${document.body.textContent}`).toBeTruthy(); await act(async () => { b!.click(); }); await settle(); };
const names = (pressed: string) => (Array.from(document.body.querySelectorAll('[role=button],button')) as HTMLElement[]).filter(b => b.getAttribute('aria-pressed') === pressed).map(b => b.getAttribute('aria-label') ?? b.textContent ?? '').filter(n => kids.some(k => n.startsWith(k.name)));
const chosen = () => ['Aarav', 'Mira'].filter(n => chip(n)?.getAttribute('aria-pressed') === 'true');
beforeEach(async () => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; await feedbackForms.wipe(); seen.forget(); memory.rows = []; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });

for (const how of [{ pane: 'msg' }, { review: 's1' }] as Record<string, string>[]) {
  const ask = () => ({ batch: 'b1', student: 'k1', ...how }), from = Object.keys(how)[0];
  it(`asked for again, with the screen left in between (${from})`, async () => { await show(ask()); expect(chosen()).toEqual(['Aarav']); await tap('Mira'); expect(chosen()).toEqual(['Mira']); await show(null); await show(ask()); expect(chosen()).toEqual(['Aarav']); });
  it(`asked for again while the screen stands (${from})`, async () => { await show(ask()); await tap('Mira'); await show(ask()); expect(chosen()).toEqual(['Aarav']); });
  it(`on the way back the chosen child stays (${from})`, async () => { const same = ask(); await show(same); await tap('Mira'); await show(null); await show(same); expect(chosen()).toEqual(['Mira']); });
}

// The review of P366, 29 Dec 2026: with the review's words really there, and with words typed for each child.
const type = async (text: string) => { const box = document.body.querySelector('textarea')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box, text); box.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(); };
const box = () => document.body.querySelector('textarea')?.value;
it('on the way back to an opening that began with a review, the child chosen there and the words stay, and the first child’s words wait', async () => {
  memory.rows = [reviewed]; const same = { batch: 'b1', student: 'k1', review: 's1' }; await show(same); expect([chosen(), box()]).toEqual([['Aarav'], 'Aarav: calm today.']); await tap('Mira'); await type('For Mira'); await show(null); await show(same);
  expect([chosen(), box()]).toEqual([['Mira'], 'For Mira']); await tap('Aarav'); expect([chosen(), box()]).toEqual([['Aarav'], 'Aarav: calm today.']);
});
it('two openings behind each other: each comes back with its own child', async () => {
  const first = { batch: 'b1', student: 'k1', pane: 'msg' }, second = { batch: 'b1', student: 'k3', pane: 'msg' }; await show(first); await tap('Mira'); await tap('⌨'); await type('For Mira'); await show(second); expect(chosen()).toEqual([]); expect(names('true')).toEqual(['Aarav Shah']); await show(first); expect([chosen(), box()]).toEqual([['Mira'], 'For Mira']);
});
it('two children with one first name: each button opens its own child, and words for one never stand under the other', async () => {
  const ask = (student: string) => ({ batch: 'b1', student, pane: 'msg' }); await show(ask('k1')); await tap('⌨'); await type('For Rao'); await show(ask('k3')); expect([names('true'), box() ?? '']).toEqual([['Aarav Shah'], '']); await show(ask('k1')); expect([names('true'), box()]).toEqual([['Aarav Rao'], 'For Rao']);
});
it('words that wait for a child come back at a tap on the name', async () => { const ask = () => ({ batch: 'b1', student: 'k1', pane: 'msg' }); await show(ask()); await tap('Mira'); await tap('⌨'); await type('one'); await show(ask()); await tap('Mira'); expect([chosen(), box()]).toEqual([['Mira'], 'one']); });
// Home ("Tell the parents": the class date) and Classes ("Provide feedback": the class and its date) name no child.
for (const [from, params] of [['Home', { session: 's1' }], ['Classes', { batch: 'b1', session: 's1' }]] as [string, Record<string, string>][]) it(`opened from ${from}, words stand under the child they were written for, and an empty form is for the whole group`, async () => {
  await show(params); expect(names('true')).toEqual([]); await show({ batch: 'b1', student: 'k2', pane: 'msg' }); await tap('⌨'); await type('For Mira'); await show({ batch: 'b1', student: 'k1', pane: 'msg' }); await show({ ...params }); expect([names('true'), box()]).toEqual([['Mira Sen'], 'For Mira']);
});

// P438, 29 Dec 2026: a kept line that may name another child is not left out without a word.
const heldRow = (...bodies: string[]) => ({ ...reviewed, notes: bodies.map((body, i) => ({ ...reviewed.notes[0], id: `n${i}`, body, created_at: `2026-12-23T12:00:0${i}Z` })) }), opened = { batch: 'b1', student: 'k1', review: 's1' }, says = () => document.body.textContent ?? '';
it('a held line stands under the draft with the word asked about; one tap adds it, and it stands there no more', async () => {
  memory.rows = [heldRow('Calm today', 'Helped Zubin up')]; await show(opened); expect(box()).toBe('Aarav: calm today.'); expect(says()).toContain('Aarav: helped Zubin up.'); expect(says()).toContain('“Zubin”');
  await tap('Add: Aarav: helped Zubin up.'); expect(box()).toBe('Aarav: calm today. Aarav: helped Zubin up.'); expect(says()).not.toContain('“Zubin”'); await type('Aarav: calm today. He helped Zubin up.'); expect(says()).not.toContain('“Zubin”');
});
it('with nothing but held lines the empty message opens in Type, so that they are seen', async () => { memory.rows = [heldRow('Helped Zubin up')]; await show(opened); expect(box()).toBe(''); expect(says()).toContain('Aarav: helped Zubin up.'); await tap('Add: Aarav'); expect(box()).toBe('Aarav: helped Zubin up.'); });
it('an added line stays with its child: another child’s form has neither the line nor the question', async () => {
  memory.rows = [heldRow('Helped Zubin up', 'Copied Kabir today')]; await show(opened); await tap('Add: Aarav: helped'); await tap('Mira'); expect(chosen()).toEqual(['Mira']); expect(says()).not.toContain('Zubin'); expect(says()).not.toContain('Kabir'); expect(box() ?? '').toBe('');
  await tap('Aarav Rao'); expect(box()).toBe('Aarav: helped Zubin up.'); expect(says()).toContain('Kabir');
});
it('a line about harm is shown as only for the coach, with nothing to add it by, and is not in the message (P445)', async () => {
  memory.rows = [heldRow('Calm today', 'Fell and hurt his knee')]; await show(opened); expect(box()).toBe('Aarav: calm today.'); expect(says()).toContain('Fell and hurt his knee'); expect(says()).toContain('Only for you'); expect(says()).toContain('never sent to parents'); expect(says()).not.toContain('Not in the message'); expect(document.querySelector('[aria-label^="Add: "]')).toBeNull();
});
it('with nothing but a line about harm the empty message opens in Type, and the line is seen there', async () => { memory.rows = [heldRow('Fell and hurt his knee')]; await show(opened); expect(box()).toBe(''); expect(says()).toContain('Fell and hurt his knee'); await tap('Mira'); expect(says()).not.toContain('hurt his knee'); });
it('nothing held, nothing said', async () => { memory.rows = [reviewed]; await show(opened); expect(says()).not.toContain('Not in the message'); });
