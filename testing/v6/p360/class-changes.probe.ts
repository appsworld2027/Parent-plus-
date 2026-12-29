// @ts-nocheck -- reads the checkout through the alias @tree, as testing/v6/p351/db.probe.ts on qa/v66
// P360, rows E1 to E4: a class that changes between recording and Save. Disposable database in memory, fictional data. Asked through the app's functions as a signed-in person.
import { afterAll, beforeAll, beforeEach, test } from 'vitest';
import { appendFileSync } from 'node:fs';
import * as W from '@tree/tests/v66-database';
const { id, owner, coach, other, admin, academy, elsewhere, rival, far, art, clay, mira, kabir, tara, dev, zoya, s2, s9, soon, c3 } = W;
const say = (row: string, what: string, ok: boolean, seen: unknown = '') => appendFileSync(`${process.env.P360_OUT}/class-changes.txt`, `${ok ? 'PASS' : 'FAIL'}  ${row}  ${what}  ->  ${(typeof seen === 'string' ? seen : JSON.stringify(seen) ?? '').slice(0, 700)}\n`);
const note = (row: string, what: string, seen: unknown) => appendFileSync(`${process.env.P360_OUT}/class-changes.txt`, `SEEN  ${row}  ${what}  ->  ${JSON.stringify(seen)?.slice(0, 700)}\n`);
let w: W.World; const no = (x: unknown) => typeof x === 'string' && /^[0-9A-Z]{5}:/.test(x);
beforeAll(async () => { w = await W.v66World(); await w.db.exec('begin'); }); afterAll(async () => { await w?.db.close(); });
beforeEach(async () => { await w.db.exec('rollback; begin'); await w.as(coach); });
let n = 7000; const next = () => id(n++);
const line = (body: string, o: object = {}) => ({ id: next(), section: 'class', body, source: 'said', quote: body, ...o }), kid = (body: string, s: string, o: object = {}) => line(body, { section: 'student', student: s, ...o });
const review = (session: string, rid: string, lines: object[], mine: object[] = [], rev = 0, skills: object[] = []) => w.fn('save_class_review', { p_review: { id: rid, session, mode: 'voice', aim: 'yes' }, p_lines: lines, p_skills: skills, p_reflections: mine, p_expected_revision: rev });
const cap = (session: string | null, cid: string, o: object = {}, lines: object[] = [], mine: object[] = []) => w.fn('save_capture', { p_capture: { id: cid, academy, ...(session ? { session } : {}), mode: 'audio', purpose: 'class', title: 'Recording ' + cid.slice(-3), words: 'words of ' + cid.slice(-3), has_sound: true, ...o }, p_lines: lines, p_skills: [], p_reflections: mine });
const list = async (fn: string, args: object) => { const ks = Object.keys(args); return w.call(`select coalesce(json_agg(x),'[]') from public.${fn}(${ks.map((k, i) => `${k} => $${i + 1}`).join()}) x`, Object.values(args)); };
const cls = (batch: string | null = null, a = academy) => list('class_memory', { p_academy: a, p_batch: batch, p_before: null, p_limit: 50 }), child = (s: string) => list('student_memory', { p_academy: academy, p_student: s, p_before: null, p_limit: 50 });
const caps = () => list('my_captures', { p_academy: academy, p_before: null, p_limit: 50 }), teach = () => list('my_teaching', { p_academy: academy, p_before: null, p_limit: 50 });
const act = async (who: string, sql: string, params: unknown[]) => { const r = (await w.rows(`select current_setting('request.jwt.claim.sub', true) s`))[0].s; await w.as(who); const x = await w.call(sql, params); await w.as(r); return x; };
const bodies = (m: any[]) => m.flatMap(r => r.notes.map((l: any) => l.body)).sort();
/** Before the change: one class recording with a line, one about Kabir, one of My teaching, one alone, a tick. */
const recorded = async (row: string, s: string, who = coach) => {
  await w.as(who); const r = [await cap(s, id(801), {}, [line('Moment: brushes')]), await cap(s, id(802), { purpose: 'student', students: [kabir] }, [kid('Moment: Kabir held it', kabir)]), await cap(s, id(803), { purpose: 'me' }, [], [{ id: id(804), body: 'I spoke too fast', source: 'said' }]), await cap(s, id(805)), await w.fn('set_activity_done', { p_session: s, p_activity: 'own:warm up', p_name: 'Warm up', p_done: true })];
  say(row, 'before the change: four recordings and a tick are taken', !r.some(no) && r[4] === true, r);
};
/** After it: everything is there once, on that class date, by every way of asking. */
const whole = async (row: string, s: string, batch: string, o: { cancelled?: boolean; asked?: string; lines: string[]; reviews?: number; kabirLines?: number }) => {
  const all = await cls(), one = all.filter((r: any) => r.session_id === s), asked = (await cls(o.asked ?? batch)).filter((r: any) => r.session_id === s);
  say(row, 'class_memory: that class date once', one.length === 1 && asked.length === 1 && all.length === 1, { rows: all.length, by: asked.length });
  const m = one[0] ?? { notes: [], done: [], reflections: [] };
  say(row, 'its lines are all there, none twice', JSON.stringify(bodies(one)) === JSON.stringify([...o.lines].sort()), bodies(one)); say(row, 'the tick and the My teaching line are there once', m.done.length === 1 && m.reflections.length === 1, { done: m.done, mine: m.reflections.length });
  say(row, 'the review is there', (o.reviews ?? 1) === (m.review ? 1 : 0), m.review ?? 'none'); say(row, `marked cancelled: ${!!o.cancelled}`, m.cancelled === !!o.cancelled, m.cancelled); say(row, 'on the right class', m.batch_id === batch, m.class_name);
  const k = await child(kabir); say(row, "on Kabir's page, once each", k.length === (o.kabirLines ?? 2) && new Set(k.map((x: any) => x.note_id)).size === k.length && k.every((x: any) => x.session_id === s), k.map((x: any) => x.body)); 
  const c = await caps(); say(row, 'Recordings: all four, once, on that date', c.length === 4 && c.every((x: any) => x.session_id === s), c.map((x: any) => x.title)); say(row, 'My teaching: once', (await teach()).length === 1, '');
};
const LINES = ['Moment: brushes', 'Moment: Kabir held it', 'Review: good class', 'Review: Kabir smiled'];
const later = (days: number) => `date_trunc('day', now()) + interval '6 hours' + ${days} * interval '1 day'`;

for (const [who, u] of [['a coach of the academy', coach], ['the owner who teaches', owner]] as const) test(`E1 cancelled, ${who}`, async () => {
  const row = `E1 ${who}:`; await recorded(row, soon, u); const c = await act(owner, 'select public.cancel_class($1,$2)', [soon, 'Rain all day']); say(row, 'the app cancels the class', c === true, c);
  const early = await cls(); say(row, 'after the cancel, before Save: what waits is readable', early.length === 1 && early[0].cancelled === true && early[0].notes.length === 2 && early[0].done.length === 1, early.map((x: any) => x.cancelled));
  const ls = [line('Review: good class'), kid('Review: Kabir smiled', kabir)], a = await review(soon, id(900), ls); say(row, 'the review is saved and takes over what waited', !no(a) && a.joined === 3, a);
  const again = await review(soon, id(900), ls); say(row, 'the same save once more: the same answer', JSON.stringify(again) === JSON.stringify(a), again); await whole(row, soon, art, { cancelled: true, lines: LINES });
  const l = await cap(soon, id(806), {}, [line('Sent late')]); say(row, 'a recording and a tick that were still on the phone are taken', !no(l) && l.state === 'joined' && (await w.fn('set_activity_done', { p_session: soon, p_activity: 'own:clean up', p_name: 'Clean up', p_done: true })) === true, l);
  const e = await review(soon, id(900), [], [], 2); say(row, 'the saved review can still be changed', !no(e) && e.revision === 3, e);
  say(row, 'a recording can be renamed and deleted', !no(await w.fn('change_capture', { p_capture: id(805), p_title: 'New', p_words: null, p_has_sound: null, p_expected_revision: 1 })) && !no(await w.fn('delete_capture', { p_capture: id(805) })), (await caps()).length);
});
test('E1 saved, then cancelled; the whole day cancelled', async () => {
  const row = 'E1 saved first:'; await recorded(row, soon); const a = await review(soon, id(900), [line('Review: good class'), kid('Review: Kabir smiled', kabir)]); say(row, 'saved', !no(a), a);
  await w.root(); const day = (await w.rows(`select (s.starts_at at time zone a.timezone)::date::text d from public.class_sessions s join public.academies a on a.id=s.academy_id where s.id=$1`, [soon]))[0].d; await w.as(coach);
  const c = await act(owner, 'select public.cancel_classes_for_day($1,$2)', [academy, day]); say(row, 'the day is cancelled by its own function', !no(c), c); await whole(row, soon, art, { cancelled: true, lines: LINES });
});
for (const when of ['before Save', 'after Save']) test(`E2 moved ${when}`, async () => {
  const row = `E2 ${when}:`; await recorded(row, soon); const ls = [line('Review: good class'), kid('Review: Kabir smiled', kabir)]; let a: any; if (when === 'after Save') a = await review(soon, id(900), ls);
  const m = await act(owner, `select public.move_class($1, ${later(4)}, ${later(4)} + interval '1 hour')`, [soon]); say(row, 'the app moves the date by three days', m === true, m);
  if (when === 'before Save') a = await review(soon, id(900), ls); say(row, 'the review is saved', !no(a) && a.revision === 1, a); await whole(row, soon, art, { lines: LINES });
  const r = (await cls())[0]; await w.root(); const at = (await w.rows(`select ${later(4)} t`))[0].t; await w.as(coach); say(row, 'it is shown under the new date', Date.parse(r.starts_at) === new Date(at).getTime(), r.starts_at); 
  say(row, 'the same save again, and a change', JSON.stringify(await review(soon, id(900), ls)) === JSON.stringify(a) && !no(await review(soon, id(900), [line('Added')], [], 1)), ''); say(row, 'still one review of this coach', (await cls()).length === 1 && bodies(await cls()).length === 5, '');
  const l = await cap(soon, id(806), {}, [line('Sent late')]); say(row, 'a recording still on the phone joins', !no(l) && l.state === 'joined', l);
});
test('E2 moved, and a child left in between', async () => {
  const row = 'E2+E4 moved past the last day of a child:'; await recorded(row, soon); await w.root(); const day = (await w.rows(`select (current_date + 2)::text d`))[0].d; await w.as(coach);
  say(row, "Kabir's last day is the day after the old date", (await act(owner, 'select public.end_enrolment($1,$2,$3::date)', [kabir, art, day])) === true, day); say(row, 'the class moves to a day after that', (await act(owner, `select public.move_class($1, ${later(6)}, ${later(6)} + interval '1 hour')`, [soon])) === true, '');
  const a = await review(soon, id(900), [line('Review: good class'), kid('Review: Kabir smiled', kabir)]); say(row, 'the review with a new line about Kabir is kept', !no(a), a);
  const b = await review(soon, id(901), [line('Review: good class')]); note(row, 'without that line it is', b); const k = await child(kabir); say(row, "the moment about Kabir is still on his page", k.some((x: any) => x.body === 'Moment: Kabir held it'), k.map((x: any) => x.body));
});
for (const when of ['before Save', 'after Save']) for (const s of [s2, soon]) test(`E3 joined ${when} ${s}`, async () => {
  const row = `E3 ${when}, ${s === s2 ? 'class of two days ago' : 'class of tomorrow'}:`; await recorded(row, s); const ls = [line('Review: good class'), kid('Review: Kabir smiled', kabir)]; let a: any; if (when === 'after Save') a = await review(s, id(900), ls);
  await w.root(); const was = await w.rows('select id, batch_id, starts_at, status from public.class_sessions order by id'); await w.as(coach);
  const m = await act(owner, 'select public.merge_batches($1,$2)', [clay, art]); say(row, 'the owner joins Little Artists into Clay with the app’s function', !no(m), m);
  await w.root(); const now = await w.rows('select id, batch_id, starts_at, status from public.class_sessions order by id'); say(row, 'the dates stay with the old class', JSON.stringify(was) === JSON.stringify(now), `${now.length} dates`); note(row, 'Kabir is now in', await w.rows('select b.name, e.starts_on, e.ends_on from public.enrolments e join public.batches b on b.id=e.batch_id where e.student_id=$1', [kabir])); await w.as(coach);
  if (when === 'before Save') { const w0 = await cls(); say(row, 'after the join, before Save: what waits is readable', w0.length === 1 && w0[0].notes.length === 2, w0.length); a = await review(s, id(900), ls); } say(row, 'the review is saved', !no(a), a);
  if (no(a)) { const b = await review(s, id(901), [line('Review: good class')]); note(row, 'without the line about Kabir', b); await w.db.exec('rollback; begin'); return; }
  await whole(row, s, art, { lines: LINES }); await whole(`${row} asked for the class it was joined into:`, s, art, { asked: clay, lines: LINES });
  const e = await review(s, id(900), [line('Added')], [], 1), l = await cap(s, id(806), {}, [line('Sent late')]); say(row, 'the review can be changed, a late recording joins it, a tick can be taken back', !no(e) && l.state === 'joined' && (await w.fn('set_activity_done', { p_session: s, p_activity: 'own:warm up', p_name: 'Warm up', p_done: false })) === false, [e, l]);
  await w.as(other); const o = await cls(); say(row, 'the coach of the other class sees none of it', o.length === 0, o.length); await w.as(owner); const ow = await cls(clay); say(row, 'the owner finds it under the joined class', ow.length === 1 && ow[0].notes.length === 6, ow.map((x: any) => x.notes?.length));
});
test('E3 joined twice, and both classes have a review', async () => {
  const row = 'E3 chain:'; await recorded(row, s2); await w.as(other); const o = await review(c3, id(950), [line('Clay review')]); await w.as(coach); say(row, 'the other coach has a review of Clay', !no(o), o);
  await w.root(); await w.db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'All Art')`, [id(29), academy]); await w.as(coach); const m = [await act(owner, 'select public.merge_batches($1,$2)', [clay, art]), await act(owner, 'select public.merge_batches($1,$2)', [id(29), clay])]; say(row, 'Little Artists into Clay, Clay into All Art', !m.some(no), m);
  const a = await review(s2, id(900), [line('Review: good class'), kid('Review: Kabir smiled', kabir)]); say(row, 'the review of the first class is saved', !no(a), a); await whole(row, s2, art, { asked: id(29), lines: LINES }); await w.as(owner); const all = await cls(id(29)); say(row, 'the owner sees both classes’ reviews under the last one, none twice', all.length === 2 && new Set(all.map((x: any) => x.review?.id)).size === 2, all.map((x: any) => x.class_name));
});
test('E3 a coach’s own class joined into an academy’s class (claim)', async () => {
  // `rival` owns a space of their own with the class Far (Omar in it) and is a coach at the academy. The two sides agree with the app's functions.
  const row = 'E3 claim:', { f3, omar } = W; await w.root(); await w.db.query(`insert into public.academy_links(id,academy_id,coach_user_id,coach_space_id,status) values ($1,$2,$3,$4,'active')`, [id(970), academy, rival, elsewhere]); await w.as(rival);
  const o = { academy: elsewhere }, r = [await cap(f3, id(801), o, [line('Moment: far')]), await w.fn('set_activity_done', { p_session: f3, p_activity: 'own:warm up', p_name: 'Warm up', p_done: true })]; say(row, 'recorded before the join', !r.some(no), r);
  const claim = await w.call('select public.claim_class($1,$2)', [far, academy]), merge = await act(owner, 'select public.merge_batches($1,$2,$3)', [art, far, claim]), done = await w.call('select public.confirm_merge($1)', [merge]); say(row, 'claimed, proposed by the owner, confirmed by the coach', done === 'applied', [claim, merge, done]);
  const a = await review(f3, id(900), [line('Review: far'), kid('Review: Omar', omar)]); say(row, 'the review is saved after the join and takes over what waited', !no(a) && a.joined === 1, a);
  const mine = await cls(null, elsewhere), by = await cls(far, elsewhere); say(row, 'the coach reads it once in their own space, tick too', mine.length === 1 && by.length === 1 && mine[0].notes.length === 3 && mine[0].done.length === 1, mine.map((x: any) => bodies([x]))); const k = await list('student_memory', { p_academy: elsewhere, p_student: omar, p_before: null, p_limit: 50 }); say(row, "and on Omar's page", k.length === 1, k.length);
  await w.as(owner); const seen = JSON.stringify([await cls(), await cls(art), await cls(null, elsewhere)]); say(row, 'the owner of the academy reads nothing of the coach’s own space', !/far|Omar/.test(seen), seen.slice(0, 200));
});
test('E4 the child left or was archived', async () => {
  const day = async (d: number) => { const u = (await w.rows(`select (current_date + ${d})::text d`))[0]; return u.d; };
  const setups: [string, () => Promise<unknown>][] = [['left today', async () => act(owner, 'select public.end_enrolment($1,$2,$3::date)', [kabir, art, await day(0)])], ['left the day after the class', async () => act(owner, 'select public.end_enrolment($1,$2,$3::date)', [kabir, art, await day(-1)])], ['left on the day of the class', async () => act(owner, 'select public.end_enrolment($1,$2,$3::date)', [kabir, art, await day(-2)])],
    ['last day set back to before the class', async () => act(owner, 'select public.end_enrolment($1,$2,$3::date)', [kabir, art, await day(-3)])], ['archived', async () => act(owner, 'select public.archive_student($1)', [kabir])], ['left and archived', async () => { await act(owner, 'select public.end_enrolment($1,$2,$3::date)', [kabir, art, await day(0)]); return act(owner, 'select public.archive_student($1)', [kabir]); }],
    ['paused from today', async () => act(owner, 'select public.pause_enrolment($1,$2,$3::date,null)', [kabir, art, await day(0)])]];
  for (const [what, go] of setups) for (const when of ['before Save', 'after Save']) { await w.db.exec('rollback; begin'); const row = `E4 ${what}, ${when}:`; await recorded(row, s2); const ls = [line('Review: good class'), kid('Review: Kabir smiled', kabir)]; let a: any; if (when === 'after Save') a = await review(s2, id(900), ls);
    const c = await go(); say(row, 'done with the app’s function', !no(c) && c !== false, c); if (when === 'before Save') a = await review(s2, id(900), ls); say(row, 'the review is kept', !no(a), a);
    if (no(a)) { const k = await child(kabir); say(row, 'what was there before is still on the child’s page', k.length === 1, k.map((x: any) => x.body)); const b = await review(s2, id(901), [line('Review: good class'), line('Review: Kabir smiled (moved to the class)')]); say(row, 'without the line about the child, or with it on the class, the same review is taken', !no(b), b); continue; }
    await whole(row, s2, art, { lines: LINES }); const l = await cap(s2, id(806), { purpose: 'student', students: [kabir] }, [kid('Sent late', kabir)]); say(row, 'a recording about the child, still on the phone, is taken', !no(l), l); const e = await review(s2, id(900), [kid('Added later', kabir)], [], no(l) ? 1 : 2); say(row, 'a line about the child can be added later', !no(e), e); await w.as(owner); say(row, 'the owner reads the page of the child', (await child(kabir)).length === 4, (await child(kabir)).length); }
  await w.db.exec('rollback; begin'); await w.as(coach); const row = 'E4 recording without a class, child archived since:'; await act(owner, 'select public.archive_student($1)', [kabir]); const x = await cap(null, id(807), { purpose: 'student', students: [kabir] }); note(row, 'answer', x); const y = await cap(s2, id(808), { purpose: 'student', students: [kabir] }); note(row, 'with its class', y);
});
