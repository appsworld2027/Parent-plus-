// @vitest-environment happy-dom
// Runs the real public/admin/courses.js in a page with a pretend server. No network, fictional data.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import client from '../config/public-client.json';
import { drawing } from '../src/curriculum/packs/drawing';

const HTML = readFileSync('public/admin/courses.html', 'utf8').replace(/^[\s\S]*<body>|<script[\s\S]*$/g, ''), CODE = readFileSync('public/admin/courses.js', 'utf8'), $ = (s: string) => document.querySelector(s) as any;
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setTimeout(r, 0)); };
const reply = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => body, text: async () => JSON.stringify(body) });
const { sessionTemplates, activities, roadmaps, code, version, label, ...details } = drawing;
const review = (over = {}) => ({ id: 'course:drawing', label: 'Drawing', mark: 'mark-1', problems: [], details: { code, version, label, ...details }, detailsChanged: false, removed: [],
  items: [...sessionTemplates.map(item => ({ list: 'sessionTemplates', item, changed: false })), ...activities.map((item, i) => ({ list: 'activities', item, changed: i === 0 })), ...roadmaps.map(item => ({ list: 'roadmaps', item, changed: false }))], ...over });
let calls: [string, any][], answers: Record<string, any>, refuse: Record<string, { code: string; message: string } | undefined>;
async function start(over: Record<string, any> = {}) {
  document.body.innerHTML = HTML; calls = []; refuse = {};
  answers = { library_admin_check: true, library_course_list: [{ id: 'coach:home_tutor', label: 'Home tutor', items: 9, published: null }, { id: 'course:drawing', label: 'Drawing', items: 30, published: 3, physical: false }], library_course_review: review(), library_course_history: [{ version: 3, note: '', at: 0, readBy: 'Asha Rao' }], library_course_publish: 4, ...over };
  sessionStorage.setItem('cp_admin', JSON.stringify({ a: 'token', r: 'renew', until: Date.now() + 1e6 }));
  (globalThis as any).fetch = async (url: string, init: any) => { const name = url.split('/').pop()!; calls.push([name, init?.body ? JSON.parse(init.body) : {}]); return refuse[name] ? reply(refuse[name], false) : reply(typeof answers[name] === 'function' ? answers[name](init?.body ? JSON.parse(init.body) : {}) : answers[name]); };
  new Function('module', CODE).call(globalThis, undefined); await settle();
}
const open = async () => { $('#courses [data-id="course:drawing"]').click(); await settle(); };
const sign = async (name = 'Asha Rao') => { $('#read').checked = true; $('#read').dispatchEvent(new Event('change')); $('#who').value = name; $('#who').dispatchEvent(new Event('input')); await settle(); };
const send = async () => { $('#end').dispatchEvent(new Event('submit', { cancelable: true })); await settle(); };
const published = () => calls.filter(c => c[0] === 'library_course_publish');
beforeEach(() => start());

describe('Courses page', () => {
  it('uses the public address and key of the app, and no other', () => { const of = (t: string) => t.match(/var URL_ = '([^']+)', KEY = '([^']+)'/)!.slice(1); expect(of(CODE)).toEqual(of(readFileSync('public/admin/copy.js', 'utf8'))); for (const v of of(CODE)) expect(JSON.stringify(client)).toContain(v); });
  it('lists courses first, then coach types, and says what was never published', () => { const rows = [...document.querySelectorAll('#courses .pick')].map(x => x.textContent); expect(rows[0]).toContain('Version 3 published'); expect(rows[1]).toContain('Coach type'); expect(rows[1]).toContain('Not published'); });
  it('shows every item with all its words, its ages, kit and supervision', async () => {
    await open(); const text = $('#items').textContent; expect(document.querySelectorAll('#items article[data-id]')).toHaveLength(review().items.length);
    for (const t of sessionTemplates) for (const w of [t.title, t.objective, ...t.materials, ...t.stages.flatMap(s => [s.title, ...s.steps])]) expect(text).toContain(w);
    for (const a of activities) for (const w of [a.title, a.objective, ...a.preparation, ...a.steps, a.easier, a.harder, ...a.equipment]) expect(text).toContain(w);
    for (const w of [...roadmaps.flatMap(r => r.weeks.map(x => x.theme)), drawing.faqDefaults.learn, drawing.welcomeKit.howClassesRun, ...drawing.opportunities.weekend]) expect(text).toContain(w);
    expect($(`[data-id="${activities[0].id}"]`).textContent).toMatch(/Changed.*Ages 3-5.*minutes.*supervis/s);
  });
  it('shows a field nobody expected, also inside a part of a lesson and a week (P266)', async () => {
    const lesson = structuredClone(sessionTemplates[0]) as any, month = structuredClone(roadmaps[0]) as any; lesson.stages[1].note = 'Hidden stage words'; month.weeks[2].note = ['Hidden week words']; lesson.stages[0].weight = 7;
    await start({ library_course_review: review({ items: [{ list: 'sessionTemplates', item: lesson, changed: true }, { list: 'roadmaps', item: month, changed: true }, { list: 'secretList', item: { id: 'x-1', title: 'Hidden list words' }, changed: true }] }) }); await open();
    for (const w of ['Hidden stage words', 'Hidden week words', 'Hidden list words']) expect($('#items').textContent).toContain(w); expect($('#items').textContent).toContain('Share of the time: 7');
  });
  it('says at the top why a course is held', async () => { await start({ library_course_review: review({ details: { ...review().details, held: 'A swimming coach must read this first.' } }), library_course_history: [] }); await open(); expect($('#held').textContent).toContain('A swimming coach must read this first.'); await sign(); expect($('#pub').disabled).toBe(false); });
  it('no longer says so once a person has published it', async () => { await start({ library_course_review: review({ details: { ...review().details, held: 'The founder must read it first.' } }) }); await open(); expect($('#held').textContent).toBe(''); });
  it('can show only what changed, and names what was taken out', async () => { await start({ library_course_review: review({ removed: ['Old idea'] }) }); await open(); expect($('#sum').textContent).toContain('1 changed'); expect($('#sum').textContent).toContain('taken out: Old idea'); $('#show button:last-child').click(); expect([...document.querySelectorAll('#items article')].map(x => (x as HTMLElement).dataset.id)).toEqual([activities[0].id]); });
  it('publishes only after the tick and a name, with the mark of the list that was read', async () => {
    await open(); expect($('#pub').disabled).toBe(true); await send(); await sign('Al'); expect($('#pub').disabled).toBe(true); await send(); expect(published()).toEqual([]);
    await sign(' Asha Rao '); expect($('#pub').disabled).toBe(false); await send(); expect(published()).toEqual([['library_course_publish', { p_id: 'course:drawing', p_read_by: 'Asha Rao', p_read_mark: 'mark-1', p_note: '' }]]); expect($('#msg').textContent).toContain('published as version 4'); expect($('#read').checked).toBe(false);
  });
  it('says what stops a course, and does not publish it', async () => { await start({ library_course_review: review({ problems: [`${activities[0].id}: must be supervised`, 'needs a month plan'] }) }); await open(); await sign(); expect($('#stops').textContent).toContain(`${activities[0].title}: must be supervised`); expect($('#stops').textContent).toContain('needs a month plan'); expect($('#pub').disabled).toBe(true); await send(); expect(published()).toEqual([]); });
  it('does not publish what coaches already have', async () => { await start({ library_course_review: review({ items: review().items.map(i => ({ ...i, changed: false })) }) }); await open(); await sign(); expect($('#why').textContent).toContain('already have'); expect($('#pub').disabled).toBe(true); });
  it('a course that changed after it was opened must be read again', async () => { await open(); await sign(); refuse.library_course_publish = { code: 'P0409', message: 'This course changed after it was read. Read the list again.' }; answers.library_course_review = review({ mark: 'mark-2' }); await send(); expect($('#msg').textContent).toContain('read it again'); expect($('#read').checked).toBe(false); expect($('#pub').disabled).toBe(true); });
  it('keeps the tick and the name when publishing fails for another reason', async () => { await open(); await sign(); refuse.library_course_publish = { code: '22023', message: 'Not published. Something.' }; await send(); expect($('#msg').textContent).toBe('Not published. Something.'); expect($('#pub').disabled).toBe(false); expect($('#who').value).toBe('Asha Rao'); });
  it('history names who read each version', async () => { await open(); $('#his').click(); expect($('#hist').textContent).toMatch(/Version 3.*read by Asha Rao/); });
  it('words from the database stay words', async () => { const evil = '<img src=x onerror=alert(1)>'; await start({ library_course_list: [{ id: 'course:drawing', label: evil, items: 1, published: null }], library_course_review: review({ label: evil, problems: [evil], removed: [evil], items: [{ list: 'activities', item: { ...activities[0], title: evil, steps: [evil] }, changed: true }] }) }); await open(); expect($('#app img')).toBeNull(); expect($('#items').textContent).toContain(evil); });
  it('someone who is not an admin sees nothing; signing out empties the page, also for a late answer', async () => {
    await start({ library_admin_check: false }); expect($('#app').hidden).toBe(true); expect($('#inmsg').textContent).toContain('not a content admin'); expect(calls.map(c => c[0])).toEqual(['library_admin_check']);
    await start(); $('#courses [data-id="course:drawing"]').click(); $('#out').click(); await settle(); expect($('#app').hidden).toBe(true); for (const x of ['#items', '#name', '#courses', '#stops']) expect($(x).textContent, x).toBe(''); expect(sessionStorage.getItem('cp_admin')).toBeNull();
  });
  describe('Load the newest courses', () => {
    const seed = { held: [{ id: 'course:swimming', label: 'Swimming' }], courses: [{ id: 'course:chess', label: 'Chess', items: [] }, { id: 'course:drawing', label: 'Drawing', items: [] }, { id: 'coach:home_tutor', label: 'Home tutor', items: [] }] };
    const sent = () => calls.filter(c => c[0] === 'library_course_sync').map(c => c[1].p_course.id), press = async () => { $('#load').click(); await settle(); };
    const begin = (over = {}) => start({ 'course-seed.json': seed, library_course_sync: (a: any) => (a.p_course.id === 'course:chess' ? 12 : 0), ...over });
    it('nothing is loaded until the button is pressed; then one course a call, and a clear end', async () => {
      await begin(); expect(sent()).toEqual([]); await press(); expect(sent()).toEqual(['course:chess', 'course:drawing', 'coach:home_tutor']);
      const t = $('#loading').textContent; expect(t).toContain('Done.'); expect(t).toContain('1 new or changed'); expect(t).toContain('2 already up to date'); expect(t).toContain('Nothing was published'); expect(t).toContain('Swimming'); expect($('#load').disabled).toBe(false);
      expect(calls.filter(c => c[0] === 'library_course_list')).toHaveLength(2); expect(published()).toEqual([]);
    });
    it('a held course that is in the list already is not mentioned', async () => { await begin({ library_course_list: [{ id: 'course:swimming', label: 'Swimming', items: 5, published: null }] }); await press(); expect($('#loading').textContent).not.toContain('Swimming'); });
    it('shows how far it is, and a second press meanwhile does nothing', async () => {
      await begin(); let go = () => {}; const before = globalThis.fetch; (globalThis as any).fetch = async (u: string, i: any) => { if (u.endsWith('library_course_sync') && i.body.includes('course:drawing')) await new Promise<void>(r => { go = r; }); return before(u, i); };
      await press(); expect($('#loading').textContent).toBe('Loading 2 of 3: Drawing'); expect($('#load').disabled).toBe(true); $('#load').onclick(); go(); await settle(); expect(sent()).toHaveLength(3);
    });
    it('one course that is refused does not stop the others, and is named with the reason', async () => {
      await begin(); const before = globalThis.fetch; (globalThis as any).fetch = async (u: string, i: any) => (u.endsWith('library_course_sync') && i.body.includes('course:chess') ? reply({ code: '22023', message: 'This file is older' }, false) : before(u, i));
      await press(); expect(sent()).toEqual(['course:drawing', 'coach:home_tutor']); const t = $('#loading').textContent; expect(t).not.toContain('Done.'); expect(t).toContain('1 could not be loaded'); expect(t).toContain('Chess: This file is older');
    });
    it('stops at once when the account may not, or the database has no such step yet', async () => {
      for (const code of ['42501', 'PGRST202']) { await begin(); refuse.library_course_sync = { code, message: 'No' }; await press(); expect(sent()).toHaveLength(1); expect($('#loading').textContent).toContain('Stopped'); expect($('#load').disabled).toBe(false); }
    });
    it('a lost connection stops it once, not once per course', async () => {
      await begin(); const before = globalThis.fetch; (globalThis as any).fetch = async (u: string, i: any) => { if (u.endsWith('library_course_sync')) { calls.push(['tried', {}]); throw new TypeError('Failed to fetch'); } return before(u, i); };
      await press(); expect(calls.filter(c => c[0] === 'tried')).toHaveLength(1); expect($('#loading').textContent).toContain('Check your connection');
    });
    it('says so when the file cannot be read, and stops when the person signs out', async () => {
      await begin({ 'course-seed.json': null }); await press(); expect($('#loading').textContent).toContain('Stopped'); expect(sent()).toEqual([]);
      await begin(); $('#load').click(); $('#out').click(); await settle(); expect(sent()).toEqual([]); expect($('#loading').textContent).toBe('');
    });
  });
});
