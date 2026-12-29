// @vitest-environment happy-dom
// QA-DEF-15062, review of 29 Dec 2026: an answer that comes late (the words of a recording, a send) belongs to the form that asked for it, and never writes over another child's words. The real Feedback and Review screens with the real way back. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => { const q: any = new Proxy(() => q, { get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok({ data: [], error: null }) : () => q) }); return { supabase: { rpc: (n: string, a: any) => (globalThis as any).__rpc(n, a), from: (n: string) => (globalThis as any).__from?.(n) ?? q, auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) }, functions: { invoke: async () => ({}) } } }; });
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const academy = { id: 'a1', role: 'owner', timezone: 'Asia/Kolkata' };
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy }) }));
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }, { id: 'k3', name: 'Aarav Shah' }], enrolments = kids.map(k => ({ id: `e-${k.id}`, student_id: k.id, batch_id: 'b1', starts_on: '2026-01-01', ends_on: null }));
const people = { roster: { students: kids, batches: [{ id: 'b1', name: 'Clay' }], enrolments, pauses: [], contacts: [] }, sessions: [], runs: [], teach: { timezone: 'Asia/Kolkata', batches: [], students: [], enrolments: [], sessions: [] } };
vi.mock('../../src/v6/students/usePeople', () => ({ usePeople: () => ({ people, failed: false, reload: () => {}, academy: 'a1', userId: 'u1', role: academy, timezone: 'Asia/Kolkata' }) }));
const memory = vi.hoisted(() => ({ rows: [] as unknown[] }));
vi.mock('../../src/v6/memory/service', async real => ({ ...await real<object>(), loadClasses: async () => memory.rows, loadKnown: async () => kids }));
const numbers = vi.hoisted(() => ({ given: 0 }));
vi.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++numbers.given}` }));
// The real store on a pretend phone, so that the app can be started again in between.
const phone = vi.hoisted(() => ({ kept: new Map<string, string>(), now: null as any }));
vi.mock('../../src/v6/students/forms', async () => { const { createForms } = await import('../../src/v6/students/formStore'), disk = { getItem: async (k: string) => phone.kept.get(k) ?? null, setItem: async (k: string, v: string) => { phone.kept.set(k, v); }, removeItem: async (k: string) => { phone.kept.delete(k); } };
  phone.now = { store: createForms(disk), restart: () => { phone.now.store = createForms(disk); } }; const feedbackForms: any = new Proxy({}, { get: (_, k) => (...a: any[]) => phone.now.store[k](...a) }); return { feedbackForms, keep: feedbackForms.keep, written: feedbackForms.written, forget: feedbackForms.forget }; });
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaView: ({ children }: React.PropsWithChildren) => <div>{children}</div>, SafeAreaInsetsContext: R.createContext(null) }; });
vi.mock('../../src/voice/Recorder', async real => ({ ...await real<object>(), createWebEngine: () => ({ start: async () => {}, stop: async () => ({ blob: new Blob(['x']) }), cancel: () => {} }) }));
vi.mock('../../src/v6/students/spoken', async real => ({ ...await real<object>(), heardWords: async () => { await (globalThis as any).__hear; return 'Tried hard today'; } }));
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ShellContext } from '../../src/v6/shell/context';
import { ReviewScreen } from '../../src/v6/students/ReviewScreen';
import { step, START, type NavState } from '../../src/v6/shell/nav';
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
const chosen = () => ['Aarav', 'Mira'].filter(n => chip(n)?.getAttribute('aria-pressed') === 'true');
beforeEach(async () => { process.env.EXPO_PUBLIC_COACH_V6 = 'on'; await feedbackForms.wipe(); seen.forget(); memory.rows = []; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} })); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });


const type = async (text: string) => { const box = document.body.querySelector('textarea')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box, text); box.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(); };
const box = () => document.body.querySelector('textarea')?.value;
let nav: NavState = START, calls: [string, any][] = [], gate: Promise<void> | null = null, lost = false;
const draw = async () => { const at = nav.at; const S = at.route === 'feedback' ? FeedbackScreen : at.route === 'review' ? ReviewScreen : () => null;
  const sh = { ...(shell as object), go: (route: any, params: any) => { nav = step(nav, { type: 'go', route, params }); }, back: () => { nav = step(nav, { type: 'back' }); }, replace: (route: any, params: any) => { if (nav.at === at) nav = step(nav, { type: 'replace', route, params }); } } as never;
  await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={sh}><S key={at.route} params={at.params} /></ShellContext.Provider></FeedbackProvider>); }); await settle(); };
const press = async (n: string) => { await tap(n); await draw(); };
const go = async (route: any, params: any) => { nav = step(nav, { type: 'go', route, params }); await draw(); };
const tab = async () => { nav = step(nav, { type: 'tab', route: 'today' }); await draw(); };
beforeEach(() => { nav = START; calls = []; gate = null; lost = false; (globalThis as any).__rpc = async (n: string, a: any) => { calls.push([n, a]); if (n === 'save_observation') return { data: { id: a.target_observation, revision: 1, status: 'recorded' }, error: null }; if (n === 'queue_parent_feedback') { if (gate) await gate; if (lost) throw new Error('Failed to fetch'); return { data: a.selected_students, error: null }; } return { data: [], error: null }; }; });

const ask = (student: string) => ({ batch: 'b1', student, pane: 'msg' });
for (const [name, before] of [['Mira has typed words and stands in Voice', true], ['Mira has nothing', false]] as const) it(`tap a name while the recording is read: ${name}`, async () => {
  let done = () => {}; (globalThis as any).__hear = new Promise<void>(r => { done = r; });
  if (before) { await go('feedback', ask('k2')); await press('⌨'); await type('For Mira'); await press('🎙'); await tab(); }
  await go('feedback', ask('k1')); await press('🎙'); const rec = document.body.querySelector('[aria-label*="ecord"]') as HTMLElement; expect(rec, document.body.innerHTML.slice(0, 3000)).toBeTruthy(); await act(async () => rec.click()); await settle(); const stop = document.body.querySelector('[aria-label*="top"]') as HTMLElement; expect(stop).toBeTruthy(); await act(async () => stop.click()); await settle();
  await press('Mira'); const at1 = chosen(); done(); await settle(); const at2 = chosen();
  await tab(); await go('feedback', ask('k2')); if (box() === undefined) await press('⌨'); const mira = box(); const w = (await feedbackForms.waiting('u1', 'a1')).map(d => d.items.map(i => i.text));
  expect({ at1, at2, mira, w }).toEqual({ at1: ['Mira'], at2: ['Mira'], mira: before ? 'For Mira' : '', w: [['Tried hard today']] });
});
it('sends to the child named, Edit keeps', async () => {
  await go('feedback', { batch: 'b1', student: 'k1', pane: 'msg' }); await press('Mira'); await press('⌨'); await type('Lovely work'); await press('Preview'); expect(document.body.textContent).toContain('Private to Mira'); await press('Edit'); expect([chosen(), box()]).toEqual([['Mira'], 'Lovely work']); await press('Preview'); await new Promise(r => setTimeout(r, 700)); await press('Approve');
  const q = calls.find(c => c[0] === 'queue_parent_feedback')!; expect(q, document.body.textContent + JSON.stringify(calls.map(c => c[0]))).toBeTruthy(); expect(q[1].selected_students).toEqual(['k2']); expect(calls.find(c => c[0] === 'save_observation')![1].note_text).toBe('Lovely work.'); expect(nav.at.route).toBe('sent');
  nav = step(nav, { type: 'back' }); await draw(); expect([chosen(), box() ?? '']).toEqual([['Mira'], '']);
});
it('coach leaves while sending and writes for another child: those words stay', async () => {
  let open = () => {}; gate = new Promise<void>(r => { open = r; });
  await go('feedback', { batch: 'b1', student: 'k1', pane: 'msg' }); await press('⌨'); await type('Lovely work'); await press('Preview'); await new Promise(r => setTimeout(r, 700)); await press('Approve'); expect(calls.some(c => c[0] === 'queue_parent_feedback')).toBe(true);
  await tab(); await go('feedback', { batch: 'b1', student: 'k2', pane: 'msg' }); await press('⌨'); await type('For Mira'); open(); await settle(); await tab();
  await go('feedback', { batch: 'b1', student: 'k2', pane: 'msg' }); const mira = box(); await tab(); await go('feedback', { batch: 'b1', student: 'k1', pane: 'msg' }); expect({ mira, aarav: box() }).toEqual({ mira: 'For Mira', aarav: undefined });
});
it('a transcript that arrives while the typed message is being sent: the sent words are gone, what was heard waits (QA-DEF-15063)', async () => {
  let done = () => {}, open = () => {}; (globalThis as any).__hear = new Promise<void>(r => { done = r; }); gate = new Promise<void>(r => { open = r; });
  const mark = async (part: string) => { const b = document.body.querySelector(`[aria-label*="${part}"]`) as HTMLElement; expect(b, part).toBeTruthy(); await act(async () => b.click()); await settle(); };
  await go('feedback', ask('k1')); await press('🎙'); await mark('ecord'); await mark('top'); await press('⌨'); await type('Lovely work'); await press('Preview'); await new Promise(r => setTimeout(r, 700)); await press('Approve'); expect(calls.some(c => c[0] === 'queue_parent_feedback')).toBe(true);
  done(); await settle(); open(); await settle(); await tab();
  await go('feedback', ask('k1')); expect(document.body.textContent).toContain('Tried hard today'); await press('⌨'); expect(box()).toBe(''); expect((await feedbackForms.waiting('u1', 'a1')).map(d => d.items.map(i => i.text))).toEqual([['Tried hard today']]);
});
it('words begun for a child who has since left stand under nobody, never under Whole group, until the coach chooses (QA-DEF-15067)', async () => {
  const pressed = (n: string) => chip(n)?.getAttribute('aria-pressed') === 'true', first = enrolments[0] as { ends_on: string | null };
  await go('feedback', ask('k1')); await press('⌨'); await type('Lovely work'); await tab(); first.ends_on = '2026-01-02';
  try {
    await go('feedback', { batch: 'b1', pane: 'msg' }); expect({ text: box(), group: pressed('Whole group'), chosen: chosen() }).toEqual({ text: 'Lovely work', group: false, chosen: [] }); expect(document.body.textContent).toContain('Choose who this is about first');
    await press('Preview'); expect(nav.at.route).toBe('feedback'); expect(box()).toBe('Lovely work');
    await press('Mira'); expect({ text: box(), chosen: chosen() }).toEqual({ text: 'Lovely work', chosen: ['Mira'] }); expect(document.body.textContent).not.toContain('Choose who this is about first'); await press('Preview'); expect(nav.at.route).toBe('review');
  } finally { first.ends_on = null; }
});
it('and the group can still be chosen for them, by the coach’s own tap (QA-DEF-15067)', async () => {
  const first = enrolments[0] as { ends_on: string | null }; await go('feedback', ask('k1')); await press('⌨'); await type('We sang'); await tab(); first.ends_on = '2026-01-02';
  try { await go('feedback', { batch: 'b1', pane: 'msg' }); await press('Whole group'); expect(chip('Whole group')?.getAttribute('aria-pressed')).toBe('true'); expect(box()).toBe('We sang'); await press('Preview'); expect(nav.at.route).toBe('review'); } finally { first.ends_on = null; }
});

/** Preview, then Approve: what went to the server, as number and words. */
const approve = async () => { await press('Preview'); await new Promise(r => setTimeout(r, 700)); await press('Approve'); };
/** The app itself asks a lost request again before it says so. */
const refused = async () => { for (let i = 0; i < 80 && document.body.textContent!.includes('Sending…'); i++) await settle(); expect(document.body.textContent).not.toContain('Sending…'); expect(nav.at.route).toBe('review'); await draw(); };
const saves = () => calls.filter(c => c[0] === 'save_observation').map(c => ({ id: c[1].target_observation as string, words: c[1].note_text as string }));
const queued = () => calls.filter(c => c[0] === 'queue_parent_feedback').length;
const restart = async () => { await feedbackForms.settled(); await act(async () => root.unmount()); root = createRoot(host); nav = START; phone.now.restart(); };
const review = (id: string, body: string) => ({ session_id: id, batch_id: 'b1', class_name: 'Clay', starts_at: '2026-12-23T10:30:00Z', ends_at: '2026-12-23T11:30:00Z', cancelled: false, coach_id: 'u1', coach_name: 'Asha', mine: true, reflections: [], done: [], notes: [{ id: `n-${id}`, section: 'student', student: 'k2', student_name: 'Mira', activity_key: null, activity_name: null, worked: null, body, source: 'said', quote: null, at_seconds: null, edited: false, safety: null, capture: null, created_at: '2026-12-23T12:00:00Z', skills: [] }], review: { id: `r-${id}`, revision: 1, mode: 'voice', seconds: 40, aim: null, pace: null, topic: null, course: null, course_month: null, course_week: null, lesson: null, saved_at: '2026-12-23T12:00:00Z' } });
const fromReview = (id: string) => ({ batch: 'b1', review: id, student: 'k2' });

it('words typed for a child stay when that child’s Quick message is answered late, with Type opened in between (P371, F1)', async () => {
  let open = () => {}; gate = new Promise<void>(r => { open = r; });
  await go('feedback', ask('k1')); await press('⌨'); await type('My typed words'); await press('⚡'); await press('Growing'); await approve(); expect(queued()).toBe(1);
  await tab(); await go('feedback', ask('k1')); await press('⌨'); expect(box()).toBe('My typed words'); await tab(); open(); await settle();
  await go('feedback', ask('k1')); if (box() === undefined) await press('⌨'); expect(box()).toBe('My typed words'); await press('⚡'); expect(chip('Growing')?.getAttribute('aria-pressed')).not.toBe('true');
});
it('a Quick message that is sent without any interruption leaves the typed words (QA-DEF-15077)', async () => {
  await go('feedback', ask('k1')); await press('⌨'); await type('My typed words'); await press('⚡'); await press('Growing'); await approve(); expect(nav.at.route).toBe('sent');
  await tab(); await go('feedback', ask('k1')); if (box() === undefined) await press('⌨'); expect(box()).toBe('My typed words');
});
it('and a typed message leaves the Quick choices (QA-DEF-15077)', async () => {
  await go('feedback', ask('k1')); await press('Growing'); await press('⌨'); await type('My typed words'); await approve(); expect(nav.at.route).toBe('sent');
  await tab(); await go('feedback', ask('k1')); expect(chip('Growing')?.getAttribute('aria-pressed')).toBe('true'); await press('⌨'); expect(box()).toBe('');
});
for (const again of [false, true]) it(`the same words, cleared and typed once more after a send without an answer, go under the first number${again ? ', also when the app was started again' : ''} (QA-DEF-15078)`, async () => {
  lost = true; await go('feedback', ask('k1')); await press('⌨'); await type('Lovely work'); await approve(); await refused(); expect(queued()).toBeGreaterThan(0); const before = saves().length;
  await press('Edit'); await type(''); await tab(); await go('feedback', ask('k2')); await press('⌨'); await type('For Mira'); await tab(); if (again) await restart();
  lost = false; await go('feedback', ask('k1')); if (box() === undefined) await press('⌨'); expect(box()).toBe(''); await type('Lovely work'); await approve(); expect(nav.at.route).toBe('sent');
  const all = saves(); expect(all.length).toBeGreaterThan(before); expect(new Set(all.map(s => s.words))).toEqual(new Set(['Lovely work.'])); expect(new Set(all.map(s => s.id)).size).toBe(1);
});
it('the same Quick choices too (QA-DEF-15078)', async () => {
  lost = true; await go('feedback', ask('k1')); await press('Growing'); await approve(); await refused(); expect(queued()).toBeGreaterThan(0); const before = saves().length; await press('Edit'); await press('Growing'); await tab(); await go('feedback', ask('k2')); await tab();
  lost = false; await go('feedback', ask('k1')); await press('Growing'); await approve(); const all = saves(); expect(all.length).toBeGreaterThan(before); expect(new Set(all.map(s => s.id)).size).toBe(1);
});
it('words that were answered are a new message when the coach writes them again', async () => {
  for (let i = 0; i < 2; i++) { await go('feedback', ask('k1')); await press('⌨'); await type('Lovely work'); await approve(); expect(nav.at.route).toBe('sent'); await tab(); } const all = saves(); expect(all[1].id).not.toBe(all[0].id);
});
it('words of a review that were sent are not offered again after the app was started again; another review’s are (QA-DEF-15079)', async () => {
  memory.rows = [review('s1', 'Kept trying'), review('s2', 'Sang along')]; await go('feedback', fromReview('s1')); expect(box()).toBe('Mira: kept trying.'); await approve(); expect(nav.at.route).toBe('sent');
  await restart(); await go('feedback', fromReview('s1')); expect(box() ?? '').toBe(''); await tab(); await go('feedback', fromReview('s2')); expect(box()).toBe('Mira: sang along.');
});
it('a transcript that comes while Preview is open leaves the message there, and it can be sent (QA-DEF-15080)', async () => {
  let done = () => {}; (globalThis as any).__hear = new Promise<void>(r => { done = r; });
  const mark = async (part: string) => { const b = document.body.querySelector(`[aria-label*="${part}"]`) as HTMLElement; expect(b, part).toBeTruthy(); await act(async () => b.click()); await settle(); };
  await go('feedback', ask('k1')); await press('🎙'); await mark('ecord'); await mark('top'); await press('⌨'); await type('Lovely work'); await press('Preview'); done(); await settle(); await draw(); expect(document.body.textContent).toContain('Lovely work.');
  await new Promise(r => setTimeout(r, 700)); await press('Approve'); expect(saves().map(s => s.words)).toEqual(['Lovely work.']); await tab(); await go('feedback', ask('k1')); expect(document.body.textContent).toContain('Tried hard today'); await press('⌨'); expect(box()).toBe('');
});
it('the answer comes while the coach writes in Type for that child: the sent Quick choices go from the open form too, the words stay (QA-DEF-15077)', async () => {
  let open = () => {}; gate = new Promise<void>(r => { open = r; }); await go('feedback', ask('k1')); await press('Growing'); await approve(); expect(queued()).toBe(1); await tab();
  await go('feedback', ask('k1')); await press('⌨'); await type('My typed'); open(); await settle(); expect(box()).toBe('My typed'); await type('My typed words'); await press('⚡'); expect(chip('Growing')?.getAttribute('aria-pressed')).toBe('false'); await tab(); await go('feedback', ask('k1')); if (box() === undefined) await press('⌨'); expect(box()).toBe('My typed words');
});

// ---- P401: a number belongs to one send. A pretend server that keeps what the real functions keep: notes with a revision, and what went out under which number.
const server = () => {
  const notes = new Map<string, { text: string; revision: number }>(), went = new Map<string, { text: string; to: string[]; revision: number }>(), arrives = (at: string) => { if (s.arrive === at) s.late.splice(0).forEach(f => f()); }, s = { notes, went, fail: '' as '' | 'offline' | 'before' | 'after' | 'no' | 'late', /** Requests that are still on their way, and the moment at which they arrive. */ late: [] as (() => void)[], arrive: '', reads: 0, blind: false, got: (child: string) => [...went.values()].filter(x => x.to.includes(child)).map(x => x.text) };
  (globalThis as any).__from = (table: string) => { let id = ''; const q: any = { select: () => q, neq: () => q, limit: () => q, maybeSingle: () => q, eq: (_: string, v: string) => { id = v; return q; }, then: (ok: (v: unknown) => void) => { const read = s.blind ? { data: null, error: { message: 'Failed to fetch' } } : table === 'observations' ? { data: notes.has(id) ? { revision: notes.get(id)!.revision } : null, error: null } : { data: went.has(id) ? [{ id }] : [], error: null }; if (table !== 'observations') arrives(`read ${++s.reads}`); ok(read); } }; return table === 'observations' || table === 'parent_feedback_handoffs' ? q : undefined; };
  /** As the real function: one request for ever under a number, and only for the version of the note that it names. */
  const queue = (a: any) => { const id = a.target_request, was = went.get(id), note = notes.get(a.target_observation); if (was) return was.revision === a.expected_revision ? null : { code: 'P0409', message: 'Review retry changed' }; if (note?.revision !== a.expected_revision) return { code: 'P0409', message: 'Reopen saved feedback before reviewing' }; went.set(id, { text: note!.text, to: a.selected_students, revision: a.expected_revision }); return null; };
  const old = (globalThis as any).__rpc; (globalThis as any).__rpc = async (n: string, a: any) => {
    if (n === 'save_observation' && s.fail === 'offline') { calls.push([n, a]); throw new Error('Failed to fetch'); }
    if (n === 'save_observation') { calls.push([n, a]); const id = a.target_observation, was = notes.get(id); if ((was?.revision ?? 0) !== a.expected_revision && was?.text !== a.note_text) return { data: null, error: { message: 'Observation changed' } }; if (was?.text !== a.note_text) notes.set(id, { text: a.note_text, revision: (was?.revision ?? 0) + 1 }); const saved = { data: { id, revision: notes.get(id)!.revision, status: 'recorded' }, error: null }; arrives('save'); return saved; }
    if (n === 'queue_parent_feedback') { calls.push([n, a]); if (gate) await gate; if (s.fail === 'before') throw new Error('Failed to fetch'); if (s.fail === 'no') return { data: null, error: { code: '42501', message: 'Feedback unavailable' } }; if (s.fail === 'late') { s.late.push(() => { queue(a); }); throw new Error('Failed to fetch'); } const error = queue(a); if (error) return { data: null, error }; if (s.fail === 'after') throw new Error('Failed to fetch'); return { data: a.selected_students, error: null }; }
    return old(n, a); };
  return s; };
afterEach(() => { delete (globalThis as any).__from; });
const writeFor = async (child: string, text: string) => { await tab(); await go('feedback', ask(child)); await press('⌨'); await type(text); await approve(); };
const page = () => document.body.textContent!, GONE = 'Your first message has already gone';
const correct = async () => { await tap('Approve as a correction'); await draw(); };

it('G1: after a correction the first words can be sent again, and "Sent" is true', async () => {
  const s = server(); s.fail = 'after'; await writeFor('k1', 'Lovely work'); await refused(); s.fail = ''; await press('Edit'); await type('Lovely work today'); await approve(); expect(page()).toContain(GONE); await correct(); expect(nav.at.route).toBe('sent');
  await writeFor('k1', 'Lovely work'); expect(nav.at.route).toBe('sent'); expect(s.got('k1')).toEqual(['Lovely work.', 'Lovely work today.', 'Lovely work.']);
}, 20_000);
it('G1: the same when the words were turned to another child in between', async () => {
  const s = server(); s.fail = 'after'; await writeFor('k1', 'Lovely work'); await refused(); s.fail = ''; await press('Edit'); await press('Mira'); await approve(); expect(page()).toContain(GONE); await correct(); expect(nav.at.route).toBe('sent');
  await writeFor('k1', 'Lovely work'); expect(nav.at.route).toBe('sent'); expect([s.got('k1'), s.got('k2')]).toEqual([['Lovely work.', 'Lovely work.'], ['Lovely work.']]);
}, 20_000);
for (const again of [false, true]) it(`G2: no answer, cleared, the same words written anew${again ? ' after a restart' : ''}: the coach reads that the first went, and only their own tap sends a second`, async () => {
  const s = server(); s.fail = 'after'; await writeFor('k1', 'Lovely work'); await refused(); s.fail = ''; await press('Edit'); await type(''); if (again) await restart();
  await writeFor('k1', 'Lovely work'); expect(nav.at.route).toBe('review'); expect(page()).toContain(GONE); expect(s.got('k1')).toHaveLength(1); await correct(); expect(nav.at.route).toBe('sent'); expect(s.got('k1')).toHaveLength(2);
}, 20_000);
it('G3: a message that is known to have gone, or was refused and then cleared, leaves no words on the phone', async () => {
  const s = server(); s.fail = 'after'; await writeFor('k1', 'Lovely work'); await refused(); s.fail = ''; await press('Edit'); await type('Other words'); await approve(); expect(page()).toContain(GONE); await feedbackForms.settled(); expect([...phone.kept.values()].join()).not.toContain('Lovely work');
  s.fail = 'no'; await writeFor('k2', 'Drew a cat'); await refused(); await press('Edit'); await type(''); await feedbackForms.settled(); expect([...phone.kept.values()].join()).not.toContain('Drew a cat');
}, 20_000);
// H1 of P407: "did not go" is said of one try. It says nothing about another try under the same number, before it or after it.
for (const way of ['type', 'quick'] as const) for (const [name, tries] of [['no connection, then a lost answer', ['offline', 'after']], ['a lost answer, then no connection', ['after', 'offline']], ['a lost answer, then a refusal', ['after', 'no']]] as const) it(`H1 ${way}: ${name}; cleared, and the same words again: the coach reads that the first went, and the parent has it once`, async () => {
  const s = server(), write = async () => { await tab(); await go('feedback', ask('k1')); if (way === 'quick') return press('Growing'); if (box() === undefined) await press('⌨'); await type('Lovely work'); };
  s.fail = tries[0]; await write(); await approve(); await refused(); s.fail = tries[1]; await new Promise(r => setTimeout(r, 700)); await press('Approve'); await refused(); s.fail = ''; expect(s.got('k1')).toHaveLength(1);
  await press('Edit'); if (way === 'quick') await press('Growing'); else await type(''); await write(); await approve(); expect(page()).toContain(GONE); expect(nav.at.route).toBe('review'); expect(s.got('k1')).toHaveLength(1);
}, 20_000);
it('nobody can say what became of the first: nothing goes, nothing is called Sent, the new words stay', async () => {
  const s = server(); s.fail = 'after'; await writeFor('k1', 'Lovely work'); await refused(); s.fail = ''; s.blind = true; const before = queued(); await writeFor('k1', 'Quite new'); expect(nav.at.route).toBe('review'); expect(page()).toContain('We can’t check right now'); expect(queued()).toBe(before); await press('Edit'); expect(box()).toBe('Quite new');
}, 20_000);
it('it did not go: the new words go, once, and the first ones never', async () => { const s = server(); s.fail = 'before'; await writeFor('k1', 'Lovely work'); await refused(); s.fail = ''; await writeFor('k1', 'Quite new'); expect(nav.at.route).toBe('sent'); expect(s.got('k1')).toEqual(['Quite new.']); }, 20_000);
// The ruling of P397: the first request is only late, the server says "did not go", and the new words go over it under the same number. Whenever it arrives, the parent has one message and the screen says which.
for (const when of ['read 1', 'read 2', 'save', 'after all']) it(`the first request is only late and arrives at "${when}": one message, and the screen says truthfully which`, async () => {
  const s = server(); s.fail = 'late'; await writeFor('k1', 'Lovely work'); await refused(); expect(s.late.length).toBeGreaterThan(0); expect(s.got('k1')).toEqual([]); s.fail = ''; s.arrive = when; s.reads = 0;
  await press('Edit'); await type('Quite new'); await approve(); if (when === 'after all') { expect(s.late.length).toBeGreaterThan(0); s.late.splice(0).forEach(f => f()); } expect(s.late).toEqual([]); expect(new Set(saves().map(x => x.id)).size).toBe(1);
  if (when.startsWith('read')) { expect(s.got('k1')).toEqual(['Lovely work.']); expect(nav.at.route).toBe('review'); expect(page()).toContain(GONE); await correct(); expect(nav.at.route).toBe('sent'); expect(s.got('k1')).toEqual(['Lovely work.', 'Quite new.']); }
  else { expect(nav.at.route).toBe('sent'); expect(s.got('k1')).toEqual(['Quite new.']); expect(s.went.get((nav.at.params as { message: string }).message)?.text).toBe('Quite new.'); }
}, 20_000);
it('the typed message is late, and arrives just as Quick choices take its number: the typed words that still stand there do not go a second time by themselves', async () => {
  const s = server(); s.fail = 'late'; await writeFor('k1', 'Lovely work'); await refused(); s.fail = ''; s.arrive = 'read 1'; s.reads = 0;
  await press('Edit'); await press('⚡'); await press('Growing'); await approve(); expect(page()).toContain(GONE); expect(s.got('k1')).toEqual(['Lovely work.']); await correct(); expect(nav.at.route).toBe('sent'); expect(s.got('k1')).toHaveLength(2);
  await tab(); await go('feedback', ask('k1')); if (box() === undefined) await press('⌨'); expect(box()).toBe('Lovely work'); await approve(); expect(s.got('k1')).toHaveLength(2); expect(nav.at.route).toBe('review'); expect(page()).toContain(GONE);
}, 20_000);
it('two messages without an answer: told that the first went, the coach goes on with the second, which had gone too: each goes once', async () => {
  const s = server(); s.fail = 'before'; await writeFor('k1', 'Lovely work'); await refused(); s.blind = true; await press('Edit'); await press('⚡'); await press('Growing'); await approve(); expect(page()).toContain('We can’t check right now');
  s.fail = 'after'; await tap('Approve anyway'); await refused(); s.fail = ''; s.blind = false; const quick = s.got('k1'); expect(quick).toHaveLength(1); const [first] = saves(); s.went.set(first.id, { text: first.words, to: ['k1'], revision: 1 }); // the first arrives after all
  await press('Approve and send'); expect(page()).toContain(GONE); await correct(); expect(nav.at.route).toBe('sent'); expect(s.got('k1').sort()).toEqual([...quick, 'Lovely work.'].sort());
}, 20_000);
it('a double tap, and a second try after a lost answer or a restart: one message', async () => {
  const s = server(); s.fail = 'after'; await tab(); await go('feedback', ask('k1')); await press('⌨'); await type('Lovely work'); await press('Preview'); await new Promise(r => setTimeout(r, 700)); await act(async () => { chip('Approve')!.click(); chip('Approve')?.click(); }); await settle(); await refused();
  await restart(); s.fail = ''; await go('feedback', ask('k1')); expect(box()).toBe('Lovely work'); await approve(); expect(nav.at.route).toBe('sent'); expect(s.got('k1')).toEqual(['Lovely work.']);
}, 20_000);
it('a second window with a copy of the form approves the same words: one message', async () => {
  const s = server(); await go('feedback', ask('k1')); await press('⌨'); await type('Lovely work'); await feedbackForms.settled(); const copy = new Map(phone.kept); await approve(); expect(nav.at.route).toBe('sent'); await feedbackForms.settled();
  phone.kept.clear(); copy.forEach((v, k) => phone.kept.set(k, v)); await act(async () => root.unmount()); root = createRoot(host); nav = START; phone.now.restart(); await go('feedback', ask('k1')); expect(box()).toBe('Lovely work'); await approve(); expect(s.got('k1')).toEqual(['Lovely work.']);
}, 20_000);
