// @ts-nocheck -- reads the checkout through the alias @tree
import { createHash } from 'node:crypto'; import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('@tree/src/auth/client', () => ({ supabase: null })); vi.mock('@tree/src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
import { LOOK, PICTURES, createLibrary } from '@tree/src/library'; import { noClass } from '@tree/src/v6/classes/picked'; import { weekFacts } from '@tree/src/v6/growth/schedule'; import { whatIf } from '@tree/src/v6/growth/slide'; import { coachFrom } from '@tree/src/v6/shell/coachFrom';
import * as W from '@tree/tests/v66-database';
const { academy, art, coach, id, kabir, mira, owner, parent, parent2, rival } = W;
describe('the app', () => {
  it('R09 the first subject drives course, look and words', () => {
    for (const [a, b, c] of [['football', 'drawing', 'chess'], ['chess', 'football', 'drawing'], ['drawing', 'chess', 'football']]) { expect(noClass([a, b, c]).course).toBe(a); const me = coachFrom({ name: 'Fictional', subjects: [a, b, c], gender: '' }); expect(me.subject).toBe(a); const lib = createLibrary({ subject: me.subject, subjectName: a, lookSubject: me.home }); if (a !== 'chess') expect(lib.look.theme.subject).toBe(a); }
  });
  it('R07 no picture file has the same bytes as another picture: activity, week and scene pictures', () => {
    const seen = new Map(), twice = []; for (const p of PICTURES.filter(p => !/^(avatar|character)\//.test(p.id))) { const h = createHash('sha256').update(readFileSync(`public${p.files[0].path.startsWith('/') ? '' : '/library/'}${p.files[0].path}`)).digest('hex'); if (seen.has(h)) twice.push([seen.get(h), p.id]); seen.set(h, p.id); }
    console.log('PICTURE KINDS', JSON.stringify(PICTURES.reduce((o, p) => { const k = p.id.split('/')[0]; o[k] = (o[k] ?? 0) + 1; return o; }, {}))); expect(twice).toEqual([]);
  });
  it('R28 a session counts one hour whatever its length', () => {
    const at = (d, m) => new Date(Date.UTC(2026, 11, d) + (m - 330) * 6e4).toISOString(), week = len => [21, 28, 35, 42].map(d => ({ id: `a${d}`, batch_id: 'a', starts_at: at(d, 960), ends_at: at(d, 960 + len), status: 'scheduled' })), f = len => weekFacts({ batches: [{ id: 'a', name: 'F' }], sessions: week(len) }, new Date('2026-12-21T04:11:00Z'), 'Asia/Kolkata');
    for (const len of [30, 60, 90, 120]) expect([len, f(len).sessions, f(len).perMonth, f(len).hoursYear]).toEqual([len, 1, 4, 52]);
  });
  it('R29 the sums hold only the three numbers', () => { for (const [b, s, f] of [[1, 4, 500], [2, 10, 900], [7, 30, 5000]]) expect(whatIf(b, s, f)).toEqual({ potential: b * s, revenue: b * s * f }); });
});
describe('the database', () => {
  let w; const o = id(901), o2 = id(902);
  beforeAll(async () => { w = await W.v66World(); }, 180000); afterAll(() => w?.db.close());
  beforeEach(async () => { await w.db.exec('begin'); }); afterEach(async () => { await w.db.exec('rollback; reset role'); });
  const MARK = 'zebra-crossing', note = (key, who, kids, text, st = 'recorded') => w.call(`select public.save_observation('${academy}','${key}',0,'${art}',null,'${who}',array[${kids.map(k => `'${k}'`)}]::uuid[],$1,'${st}')`, [text]);
  /** Every table and view of the public schema in which this person can read the words. */
  const readable = async u => { const t = await w.rows(`select c.relname n from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='public' and c.relkind in ('r','v','m','p') order by 1`), out = []; await w.as(u); for (const { n } of t) { const r = await w.call(`select count(*)::int from public."${n}" x where x::text like '%${MARK}%'`); if (typeof r === 'number' && r) out.push(n); } return out; };
  it('R24 no table shows a family, another coach or a visitor the words before the coach sends; then exactly those words, to that family (R26)', async () => {
    await w.as(owner); console.log('SAVE', await note(o, 'student', [mira], `Good ${MARK} work`)); await note(o2, 'student', [mira], `Draft ${MARK}`, 'draft');
    expect((await readable(owner)).length).toBeGreaterThan(0); for (const u of [parent, parent2, rival, null]) expect([u, await readable(u)]).toEqual([u, []]);
    await w.as(parent); const q = () => w.call(`select public.queue_parent_feedback('${academy}','${o}',1,'${o}',array['${mira}']::uuid[],'{}'::uuid[])`); expect(String(await q())).toMatch(/^42501/); await w.as(owner); console.log('SEND', await q());
    const has = await readable(parent); console.log('PARENT READS IN', has); expect(has.length).toBeGreaterThan(0); expect(JSON.stringify(await w.rows('select snapshot from public.parent_feedback_handoffs'))).toContain(`Good ${MARK} work`); await w.as(parent); expect(await w.call(`select count(*)::int from public.parent_feedback_handoffs x where x::text like '%Draft%'`)).toBe(0); for (const u of [parent2, rival, null]) expect([u, await readable(u)]).toEqual([u, []]);
  }, 120000);
  it('R24 notes of a class review and of Record are in no table a family can read', async () => {
    await w.as(coach); const r = await w.fn('save_class_review', { p_review: { id: id(911), session: W.s2, mode: 'voice', seconds: 4, aim: 'yes' }, p_lines: [{ id: id(912), section: 'student', student: mira, body: `Kept ${MARK}`, source: 'said', quote: MARK, at_seconds: 1 }], p_skills: [], p_reflections: [], p_expected_revision: 0 }); console.log('REVIEW', JSON.stringify(r)); expect(await w.rows(`select 1 from public.class_notes where body like '%${MARK}%'`)).toHaveLength(1);
    for (const u of [parent, parent2, rival, null]) expect([u, await readable(u)]).toEqual([u, []]);
  }, 120000);
  it('R25 two children of one name without a class are both kept', async () => {
    await w.as(owner); const args = (await w.rows(`select pg_get_function_identity_arguments(p.oid) a from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname='save_student_profile'`)).map(x => x.a); console.log('ARGS', args);
    const names = args[0].split(', ').map(x => x.split(' ')[0]), value = (n, i) => (/academy/.test(n) ? academy : /student$|student_id|target_student/.test(n) ? id(920 + i) : /batch_ids/.test(n) ? '{}' : /name/.test(n) && !/guard|parent|emerg/.test(n) ? 'Fictional Aarav' : /guardian/.test(n) ? '' : /level/.test(n) ? 'unassessed' : null);
    for (const i of [1, 2]) console.log('CHILD', i, await w.fn('save_student_profile', Object.fromEntries(names.map(n => [n, value(n, i)])))); expect(await w.rows(`select s.name, (select count(*)::int from public.enrolments e where e.student_id=s.id) classes from public.students s where s.name='Fictional Aarav'`)).toEqual([{ name: 'Fictional Aarav', classes: 0 }, { name: 'Fictional Aarav', classes: 0 }]);
  });
  it('R30 a page is closed to a visitor before the coach publishes, open after, closed again after Unpublish', async () => {
    await w.rows(`insert into public.coach_profile(user_id,expertise,call_name,confirmed_at) values ('${owner}',array['drawing'],'Ananya',now()) on conflict (user_id) do update set expertise=excluded.expertise, call_name=excluded.call_name, confirmed_at=now()`).catch(e => console.log('PROFILE', e.message));
    await w.as(owner); console.log('SAVED', JSON.stringify(await w.call(`select public.save_coach_page('Drawing','Fictional classes, taught my way.','4 to 7','Fictional Area','')`)).slice(0, 200)); await w.call(`select public.save_coach_page_v2('{"slug":"fictional-lotus"}'::jsonb)`);
    const door = async ref => { await w.as(null); return { page: await w.call('select public.public_coach_page_v2($1)', [ref]), extra: await w.call('select public.v6_page_extra($1)', [ref]), enquiry: await w.call(`select public.submit_page_enquiry($1,'Fictional Priya',6,'9876543210','Hello')`, [ref]) }; };
    const before = await door('fictional-lotus'); console.log('BEFORE', JSON.stringify(before)); expect([before.page, before.extra, before.enquiry]).toEqual([null, null, false]);
    await w.as(owner); const p = await w.call('select public.publish_coach_page()'); console.log('PUBLISHED', JSON.stringify(p).slice(0, 300)); const open = await door('fictional-lotus'); console.log('OPEN', JSON.stringify(open).slice(0, 300)); expect(open.page).toBeTruthy(); expect(open.enquiry).toBe(true);
    await w.as(owner); await w.call('select public.unpublish_coach_page()'); const after = await door('fictional-lotus'); expect([after.page, after.extra, after.enquiry]).toEqual([null, null, false]);
  });
  it('R36 the corrected coach type is kept on the account, readable by nobody else', async () => {
    const { OWNER_KINDS } = await import('@tree/src/v6/growth/kind'), mine = `select prefs->>'coachType' from public.coach_persona where user_id='${owner}'`; expect(OWNER_KINDS).toHaveLength(4);
    for (const k of OWNER_KINDS) { await w.as(owner); expect(String(await w.call('select public.coach_persona_save($1::jsonb)', [JSON.stringify({ declaredCoachType: k })]))).not.toMatch(/^[0-9A-Z]{5}:/); expect(await w.call(mine)).toBe(k); await w.as(rival); expect(await w.call(mine)).toBeUndefined(); }
  });
});
