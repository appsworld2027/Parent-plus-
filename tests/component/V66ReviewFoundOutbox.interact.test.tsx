// @vitest-environment happy-dom
// The review with the real outbox: drafts and refused saves together (found by a fresh reader, P356). V6.6-CHG-36: the class review as a coach does it. Nothing is sent before "Prepare my review", nothing saved before Save; it works by taps only and without any service. Invented children.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ words: [] as unknown[], sort: [] as unknown[], saves: [] as any[], fail: [] as unknown[], back: null as unknown, online: true, engine: null as unknown, rows: [] as any[], wait: null as null | Promise<void>, go: [] as unknown[], captures: [] as any[], noRow: false, unread: false, phone: { rows: new Map<string, any>(), full: false }, role: 'owner' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', role: box.role } }) }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ go: (...a: unknown[]) => box.go.push(a), record: () => undefined, review: () => undefined }) }));
vi.mock('../../src/v6/record/store/here', async () => { const r = { ...await import('../../src/v6/record/store/store'), ...await import('../../src/v6/record/store/memory') }; return { onThisPhone: r.phoneStore((() => { const shelf = r.memoryShelf(); shelf.all = box.phone.rows; // the browser's store is a shelf in memory; `rows` is what a test looks at
  return { ...shelf, rows: async () => [...box.phone.rows.values()], change: async (work: Parameters<typeof shelf.change>[0]) => { const c = work([...box.phone.rows.values()]); if (box.phone.full && c.put?.length) throw new Error('full'); c.drop?.forEach(k => box.phone.rows.delete(k)); c.put?.forEach(x => box.phone.rows.set(x.key, x)); await shelf.change(() => ({ sounds: c.sounds, dropSounds: c.dropSounds })); } }; })()) }; });
vi.mock('../../src/voice/Recorder', () => ({ createWebEngine: () => box.engine }));
vi.mock('../../src/v6/review/services', () => ({ reviewServices: { online: () => box.online, words: async (...a: unknown[]) => { box.words.push(a); return { text: 'Rehan was brave.', parts: [{ at: 1, text: 'Rehan was brave.' }] }; }, sort: async (r: unknown) => { box.sort.push(r); throw Object.assign(new Error('x'), { code: 'OFF' }); } } }));
vi.mock('../../src/v6/outbox', async real => ({ ...(await real<object>()), useKept: () => '' }));
vi.mock('../../src/v6/memory/service', async real => ({ ...(await real<object>()), loadClasses: async () => box.rows }));
vi.mock('../../src/v6/review/useReview', () => {
  const kids = [{ id: 'mira1', name: 'Mira Shah' }, { id: 'mira2', name: 'Mira Iyer' }, { id: 'rehan', name: 'Rehan Khan' }], world = { about: { session: 's1', batch: 'b1', name: 'Saplings', startsAt: '2026-12-21T10:30:00Z', endsAt: '2026-12-21T11:30:00Z' }, facts: { children: kids, everyone: [], activities: [{ key: 'own:beam walk', name: 'Beam walk' }], done: [], skills: ['balance'], pack: 'gymnastics', topic: 'Balancing', course: 'gymnastics', month: 1, week: 1, lesson: 'Balancing' }, ready: true, failed: false, again: () => undefined, timeZone: 'Asia/Kolkata', academy: 'a1', owner: 'u1', away: new Set<string>() };
  return { useReview: (ask: any) => ({ ...world, about: ask?.sessionId === 'gone' ? null : { ...world.about, session: ask?.sessionId ?? 's1' }, memory: { days: [], rows: box.rows, children: kids, failed: false, again: () => undefined } }) };
});
import { LookPreview } from '../../src/ui/v6/look';
import { drafts } from '../../src/v6/review/drafts';
import { ReviewSheet } from '../../src/v6/review/ReviewSheet';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLElement, root: Root, closed = 0;
const settle = () => act(async () => { for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 0)); });
const open = async (ask: object = {}) => { await act(async () => { root.render(<LookPreview><ReviewSheet ask={ask} onClose={() => { closed++; root.render(<LookPreview><React.Fragment /></LookPreview>); }} /></LookPreview>); }); await settle(); };
const all = () => [...document.querySelectorAll<HTMLElement>('[role=button],button,[role=checkbox]')], named = (n: string) => all().filter(b => (b.getAttribute('aria-label') ?? b.textContent) === n);
const press = async (n: string, at = 0) => { const b = named(n)[at]; if (!b) throw new Error(`no "${n}" in: ${all().map(x => x.getAttribute('aria-label') ?? x.textContent).join(' | ')}`); await act(async () => { b.click(); }); await settle(); };
const type = async (text: string) => { const f = document.querySelector('textarea')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(f, text); f.dispatchEvent(new Event('input', { bubbles: true })); }); };
const text = () => document.body.textContent ?? '';
beforeEach(() => { Object.assign(box, { words: [], sort: [], saves: [], fail: [], back: null, online: true, engine: null, rows: [], wait: null, go: [], captures: [], noRow: false, unread: false, role: 'owner' }); box.phone.rows.clear(); box.phone.full = false; closed = 0; drafts.forget(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { localStorage.clear(); sessionStorage.clear(); await act(async () => { root.unmount(); }); host.remove(); });

const mic = () => ({ start: async () => undefined, stop: async () => ({ blob: new Blob(['s'], { type: 'audio/webm' }), seconds: 1, mime: 'audio/webm' }), cancel: () => undefined, pause: () => undefined, resume: () => undefined, seconds: () => 1, soFar: async () => null });
const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
const kinds = () => [...box.phone.rows.values()].map((r: any) => r.kind);

const err = (hint: string, code = '40001') => Object.assign(new Error('x'), { code, hint });
const blockedMic = () => ({ ...mic(), start: async () => { throw new Error('busy'); } });
const row = (o: object = {}) => ({ session_id: 's1', mine: true, review: null, notes: [], reflections: [], done: [], ...o });
const note = (o: object) => ({ id: 'w1', section: 'class', student: null, body: 'The ladder was slippery', quote: 'The ladder was slippery', at_seconds: null, source: 'moment', edited: false, activity_key: null, activity_name: null, worked: null, skills: [], safety: null, capture: 'c1', created_at: '2026-12-21T10:40:00Z', ...o });

import { OUTBOX_KEY } from '../../src/v6/outbox/live';
import { newDraft } from '../../src/v6/review/draft';
const cls = { session: 's1', batch: 'b1', name: 'Saplings', startsAt: '2026-12-21T10:30:00Z', endsAt: '2026-12-21T11:30:00Z' };
const area = () => (Object.keys(localStorage).includes(OUTBOX_KEY) ? localStorage : sessionStorage);
const refuse = () => { const v = JSON.stringify([{ id: 'i1', kind: 'review', key: 's1', owner: 'u1', academy: 'a1', at: Date.now(), tried: true, before: [], refused: 'P0409', why: 'other', data: { review: { id: 'r1', session: 's1', mode: 'write' }, lines: [{ id: 'l1', section: 'class', body: 'Refused words', source: 'wrote' }], skills: [], reflections: [], base: 0, shown: { batch: 'b1', className: '', startsAt: '', endsAt: '', children: {} } } }]); localStorage.setItem(OUTBOX_KEY, v); sessionStorage.setItem(OUTBOX_KEY, v); };
const left = () => [localStorage.getItem(OUTBOX_KEY), sessionStorage.getItem(OUTBOX_KEY)].filter(x => !x?.includes('Refused')).length > 0 ? 'gone' : 'there';
it('D1 a draft and a refused save together: discarded unseen, its words stay; going on shows them', async () => {
  const here = { class: { sessionId: 's1', batchId: 'b1' } }; refuse(); await drafts.keep('u1', 'a1', { ...newDraft(cls), step: 'review', mode: 'taps', aim: 'yes' } as any, new Map());
  await open(here); expect(text()).not.toContain('Refused words'); await press('Continue my draft'); expect(text()).toContain('Refused words'); await press('Close'); await press('Finish later');
  await drafts.discard('u1', 'a1'); /* a draft that was not discarded would be offered again */ refuse(); await drafts.keep('u1', 'a1', { ...newDraft(cls), step: 'review', mode: 'taps', aim: 'yes' } as any, new Map()); await open(here); await press('Discard it and start again'); expect(left()).toBe('there'); expect(text()).toContain('Refused words');
});
it('D2 refused words, seen and finished later, then "Discard it and start again": they are gone', async () => {
  refuse(); await open({ class: { sessionId: 's1', batchId: 'b1' } }); expect(text()).toContain('Refused words'); await press('Close'); await press('Finish later'); await open({ class: { sessionId: 's1', batchId: 'b1' } }); await press('Discard it and start again'); expect(text()).not.toContain('Refused words');
});
it('D3 the draft’s class is gone: another class can still be reviewed', async () => {
  await drafts.keep('u1', 'a1', { ...newDraft({ ...cls, session: 'gone' }), step: 'write', mode: 'write', words: 'x' } as any, new Map()); await open({ class: { sessionId: 's2', batchId: 'b1' } }); expect(named('Discard it and start again').length).toBe(1);
});
