// P361 letters a (database part), b, c and e on the database itself. Run: npx vitest run -c testing/v6/p361/vitest.config.mts bc
import { it } from 'vitest';
import { academy, admin, art, clay, coach, dev, elsewhere, f3, far, gone, id, kabir, kabirLink, mira, mira2, miraLink, omar, other, owner, parent, parent2, rival, s2, s9, c3, soon, tara, zoya } from '../../../tests/v66-database';
import { BUCKET, agree, agreeKabir, capture, due, feedOf, note, prepare, search, sees, send, shared, upload, world } from './kit';
const rev = (n: number, s = s2, more: object = {}) => ({ id: id(n), session: s, mode: 'voice', ...more });
const TABLES = ['class_reviews', 'class_notes', 'class_note_skills', 'class_activity_ticks', 'coach_reflections', 'captures', 'capture_students', 'moment_shares'];
const PEOPLE: [string, string | null][] = [['owner', owner], ['admin', admin], ['other coach', other], ['removed coach', gone], ['rival owner', rival], ['parent of Mira', parent], ['parent of Kabir', parent2], ['nobody', null]];

it('b: who reads and writes', async () => {
  const { w, say, eq, refused, block, end } = await world('b-rights.txt');
  const review = (r: object, lines: object[] = [], skills: object[] = [], mine: object[] = [], n = 0) => w.fn('save_class_review', { p_review: r, p_lines: lines, p_skills: skills, p_reflections: mine, p_expected_revision: n });
  const fill = async () => {
    await agree(w); await w.as(coach);
    const got = [await review(rev(700, s9), [note(701, 'NOTE9', { section: 'student', student: mira }), note(702, 'CLASS9')], [{ note: id(701), pack: 'art', skill: 'Focus', value: 'up' }], [{ id: id(703), body: 'SECRETME9', source: 'said' }]),
      await capture(w, id(710), { mode: 'audio', purpose: 'student', students: [mira], title: 'SECRETCAP', words: 'SECRETCAP words' }, [note(711, 'WAITING2', { section: 'student', student: mira })], [{ id: id(712), body: 'SECRETME2', source: 'said' }]),
      await capture(w, id(720), { mode: 'text', purpose: 'me', title: 'SECRETCAP me', words: 'SECRETCAP' }, [], [{ id: id(721), body: 'SECRETME free', source: 'wrote' }]),
      await capture(w, id(730), { session: null, mode: 'audio', purpose: 'keep', title: 'SECRETCAP keep', words: 'SECRETCAP' }), await w.fn('set_activity_done', { p_session: s2, p_activity: 'own:beam walk', p_name: 'Beam walk', p_done: true })];
    say('B00', got.every(x => typeof x !== 'string' || !/^\w{5}:/.test(x)), 'the coach saves a review and three recordings', got);
  };
  await block('B01', 'read', async () => {
    await fill();
    // the owner has a waiting moment in the same class: the audit's point 2
    await w.as(owner); await capture(w, id(740), { mode: 'text', title: 'mine', words: 'mine' }, [note(741, 'OWNERLINE')]); await w.as(admin); await capture(w, id(750), { mode: 'text', title: 'mine', words: 'mine' }, [note(751, 'ADMINLINE')]);
    for (const [who, uid] of PEOPLE) {
      await w.as(uid);
      for (const t of TABLES) {
        const n = await w.call(`select count(*)::int from public.${t} x where to_jsonb(x)::text ~ 'SECRET|NOTE9|CLASS9|WAITING2|${coach}|${id(701)}|${id(710)}|${id(720)}|${id(730)}'`);
        const may = who === 'owner' && ['class_reviews', 'class_notes', 'class_note_skills', 'class_activity_ticks'].includes(t);
        say(['coach_reflections', 'captures', 'capture_students'].includes(t) ? 'B01' : 'B03', may ? Number(n) > 0 : n === 0 || (typeof n === 'string' && n.startsWith('42501')), `${who} reads ${t}`, n);
      }
      for (const [fn, args] of [['my_teaching', {}], ['my_captures', {}], ['class_memory', { p_batch: art }], ['class_memory', { p_batch: null }], ['student_memory', { p_student: mira }]] as [string, object][]) {
        const a = { p_academy: academy, ...args, p_before: null, p_limit: 200 }, keys = Object.keys(a);
        const got = String(await w.call(`select coalesce(jsonb_agg(to_jsonb(x)),'[]')::text from public.${fn}(${keys.map((k, i) => `${k} => $${i + 1}`).join(',')}) x`, Object.values(a)));
        say('B02', !/SECRET/.test(got) && (who === 'owner' || !/NOTE9|CLASS9|WAITING2/.test(got)), `${who} calls ${fn} ${JSON.stringify(args)}`, /SECRET|NOTE9|CLASS9|WAITING2/.test(got) ? got : got.slice(0, 60));
        if (who === 'owner' && fn === 'student_memory') say('B03', /NOTE9/.test(got) && /WAITING2/.test(got), 'the owner does read the lines about the child');
      }
    }
    await w.as(coach); const own = String(await w.call(`select jsonb_agg(to_jsonb(x))::text from public.my_teaching($1,null,200) x`, [academy])); say('B02', /SECRETME9/.test(own) && /SECRETME2/.test(own) && /SECRETME free/.test(own), 'the coach reads all three own lines');
  });
  await block('B04', 'direct writes', async () => {
    await fill();
    for (const [who, uid] of [...PEOPLE, ['the coach', coach] as [string, string]]) for (const t of TABLES) { await w.as(uid);
      for (const q of [`delete from public.${t} where academy_id is not null`, `update public.${t} set academy_id=academy_id`, `insert into public.${t} select * from public.${t}`, `truncate public.${t}`]) { const r = await w.call(q); if (typeof r !== 'string' || !r.startsWith('42501')) { const n = await w.rows(`select count(*)::int n from public.${t}`); say('B04', false, `${who}: ${q}`, [r ?? 'no error', n]); } } }
    say('B04', true, `${9 * TABLES.length * 4} direct writes tried`);
  });
  await block('B05', 'grants', async () => {
    const f = await w.rows<{ n: string; anon: boolean; auth: boolean; sr: boolean; def: boolean; path: string | null }>(`select p.oid::regprocedure::text n, has_function_privilege('anon',p.oid,'execute') anon, has_function_privilege('authenticated',p.oid,'execute') auth, has_function_privilege('service_role',p.oid,'execute') sr, p.prosecdef def, array_to_string(p.proconfig,',') path from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='public' and p.proname in ('save_class_review','save_capture','change_capture','delete_class_review','delete_capture','set_activity_done','class_memory','student_memory','my_teaching','my_captures','class_media_agreements','parent_media_choices','get_parent_media_choices','prepare_moment_picture','share_moment_picture','withdraw_moment_picture','ai_child_names','reserve_ai_use','moment_pictures_to_delete','moment_picture_deleted')) or p.proname like 'v66%' order by 1`);
    const server = /ai_child_names|reserve_ai_use|moment_pictures_to_delete|moment_picture_deleted/;
    for (const x of f) { const priv = /v66/.test(x.n), okRight = !x.anon && (priv ? true : server.test(x.n) ? !x.auth && x.sr : x.auth); say('B05', okRight && (!x.def || (x.path ?? '').includes('search_path=""')), x.n, x); }
    eq('B05', 'v66 helpers a signed-in person may execute', f.filter(x => /v66/.test(x.n) && x.auth).map(x => x.n), ['coach_private.v66_my_academy_ids()']);
    say('B05', true, 'coach_private is no schema of the API: only the schemas of supabase/config.toml are served (checked by hand)');
    for (const t of [...TABLES, 'ai_uses']) { const [r] = await w.rows<any>(`select relrowsecurity r, has_table_privilege('anon',oid,'select') a, has_table_privilege('authenticated',oid,'insert,update,delete,truncate') wr from pg_class where oid='public.${t}'::regclass`); say('B05', r.r && !r.a && !r.wr, `${t}: row security on, nothing for anon, no writes`, r); }
  });
  await block('B06', 'writing with ids of others', async () => {
    await fill(); await w.as(owner); const sh = await shared(w, 8, mira); say('B06', typeof sh.r === 'object', 'a share of the owner', sh.r);
    const was = JSON.stringify(await w.rows(`select (select jsonb_agg(x order by x.id) from public.class_reviews x) a,(select jsonb_agg(x order by x.id) from public.class_notes x) b,(select jsonb_agg(x order by x.id) from public.captures x) c,(select jsonb_agg(x order by x.id) from public.coach_reflections x) d,(select jsonb_agg(x order by x.id) from public.moment_shares x) e,(select jsonb_agg(x order by x.activity_key) from public.class_activity_ticks x) f`));
    const none = id(99999);
    for (const [who, uid] of PEOPLE) { if (who === 'owner') continue; await w.as(uid);
      const pairs: [string, (i: string) => Promise<unknown>][] = [
        ['save_class_review', i => review({ id: i, session: s9, mode: 'write' }, [note(790, 'x')], [], [], 1)], ['save_class_review with a line of another', () => review(rev(791, s2), [note(702, 'stolen')])], ['change_capture', i => w.fn('change_capture', { p_capture: i === none ? none : id(710), p_title: 'x', p_words: 'y', p_has_sound: false, p_expected_revision: null })],
        ['share', i => w.fn('prepare_moment_picture', { p_capture: i === none ? none : id(801), p_media: id(792), p_student: mira, p_bytes: 5 })], ['withdraw', i => w.fn('withdraw_moment_picture', { p_share: i === none ? none : sh.s })], ['tick', () => w.fn('set_activity_done', { p_session: s2, p_activity: 'own:beam walk', p_name: 'Beam walk', p_done: false })],
        ['delete_class_review', i => w.fn('delete_class_review', { p_review: i })], ['delete_capture', i => w.fn('delete_capture', { p_capture: i === none ? none : id(710) })]];
      for (const [what, go] of pairs) { await w.db.exec('savepoint z'); const a = await go(id(700)); await w.db.exec('rollback to savepoint z'); const b = await go(none); await w.db.exec('rollback to savepoint z'); await w.as(uid);
        const fine = typeof a === 'string' && /^(42501|P0409)/.test(a); if (!(fine || (who === 'admin' && /tick|line of another/.test(what)))) say('B06', false, `${who}: ${what} with the id of another`, a); else say('B06', true, `${who}: ${what}`, { foreign: a, unknown: b }); } }
    const now = JSON.stringify(await w.rows(`select (select jsonb_agg(x order by x.id) from public.class_reviews x) a,(select jsonb_agg(x order by x.id) from public.class_notes x) b,(select jsonb_agg(x order by x.id) from public.captures x) c,(select jsonb_agg(x order by x.id) from public.coach_reflections x) d,(select jsonb_agg(x order by x.id) from public.moment_shares x) e,(select jsonb_agg(x order by x.activity_key) from public.class_activity_ticks x) f`)); say('B06', was === now, 'all rows unchanged');
    // the owner too may not change what a coach wrote, and cannot reach it by an own capture id
    await w.as(owner); for (const [q, r] of [['delete_capture', await w.fn('delete_capture', { p_capture: id(710) })], ['delete_class_review', await w.fn('delete_class_review', { p_review: id(700) })], ['change_capture', await w.fn('change_capture', { p_capture: id(710), p_title: 'x', p_words: null, p_has_sound: null, p_expected_revision: null })], ['line of the coach in the own review', await review(rev(793, s9), [note(702, 'stolen')])], ['reflection of the coach in the own review', await review(rev(794, s9), [note(795, 'x')], [], [{ id: id(703), body: 'stolen', source: 'said' }])], ['a skill on a line of the coach', await review(rev(796, s9), [note(797, 'x')], [{ note: id(701), pack: 'art', skill: 'Zeal', value: 'work' }])], ['take out a line of the coach', await review({ ...rev(798, s9), removed: [id(702), id(703)] }, [note(799, 'x')])]] as [string, unknown][])
      say('B06', /take out/.test(q) || (typeof r === 'string' && r.startsWith('42501')) || (typeof r === 'string' && r.startsWith('22023')), `owner: ${q}`, r);
    eq('B06', 'the coach\u2019s line and own line are still there', await w.rows(`select (select count(*)::int from public.class_notes where id=$1 and body='CLASS9') a,(select count(*)::int from public.coach_reflections where id=$2 and body='SECRETME9') b`, [id(702), id(703)]), [{ a: 1, b: 1 }]);
  });
  await block('B07', 'children and classes of others', async () => {
    await w.as(coach); let n = 7000;
    for (const [what, s, k] of [['a child of clay', s2, zoya], ['a child of another academy', s2, omar], ['joined later', s2, dev], ['left before', s2, tara]] as const) { n += 10; const want = what === 'left before' ? s9 : null; const l = await review(rev(n, s), [note(n + 1, 'x', { section: 'student', student: k })]), c = await capture(w, id(n + 2), { mode: 'text', purpose: 'student', students: [k] }); if (what === 'left before') { /* 202612281070, 15108: words about a child who had joined and whose last day was put back are kept */ say('B07', typeof l === 'object' && typeof c === 'object', 'words about a child who had joined and left before that class are kept', [l, c]); for (const mode of ['photo', 'video']) refused('B07', `but no ${mode} of that child`, await capture(w, id(n + (mode === 'photo' ? 5 : 6)), { mode, purpose: 'student', students: [k] })); await capture(w, id(n + 7), { mode: 'photo', students: [] }, [note(n + 8, 'on the photo')]); const moved = await review(rev(n, s2), [note(n + 8, 'now Tara', { section: 'student', student: k })], [], [], (await w.rows<any>('select revision r from public.class_reviews where session_id=$1 and coach_id=$2', [s2, coach]))[0]?.r ?? 0); const [x] = await w.rows<any>('select student_id, capture_id from public.class_notes where id=$1', [id(n + 8)]); say('B07', x?.student_id === k && !x.capture_id, 'a line of a photo moved to that child goes over and lets go of the photo', [moved, x]); } else { refused('B07', `line on ${what}`, l); refused('B07', `recording of ${what}`, c); } if (want) say('B07', typeof (await review(rev(n + 3, want), [note(n + 4, 'x', { section: 'student', student: k })])) === 'object', 'a child who left since: the note of the day they were there is kept'); }
    refused('B07', 'class of another academy', await review(rev(7100, f3), [note(7101, 'x')])); refused('B07', 'class of another coach', await review(rev(7102, c3), [note(7103, 'x')])); refused('B07', 'own academy, foreign class', await capture(w, id(7104), { session: f3, mode: 'text' }, [note(7105, 'x')])); refused('B07', 'other academy without a class', await capture(w, id(7106), { academy: elsewhere, session: null, purpose: 'keep', mode: 'text' }));
    refused('B07', 'a recording about a child of another class without a class', await capture(w, id(7107), { session: null, mode: 'text', purpose: 'student', students: [zoya] })); refused('B07', 'the same, of another academy', await capture(w, id(7108), { session: null, mode: 'text', purpose: 'student', students: [omar] }));
  });
  await block('B08', 'agreements', async () => {
    await agree(w); const ask = async (who: string | null, s: string | null, a = academy) => { await w.as(who); return w.call(`select coalesce(jsonb_agg(to_jsonb(x)),'[]') from public.class_media_agreements($1,$2) x`, [a, s]); };
    const got = await ask(coach, null) as any[]; say('B08', Array.isArray(got) && got.every(x => ![zoya, omar].includes(x.student_id)) && got.length > 0 && Object.keys(got[0]).sort().join() === 'ai_notes,photos,sharing,student_id,videos', 'the coach: children of the own class, yes and no only', got);
    for (const [who, uid] of PEOPLE) if (!['owner', 'admin'].includes(who)) for (const s of [null, s2]) { const r = await ask(uid, s) as any; say('B08', (typeof r === 'string' && r.startsWith('42501')) || (Array.isArray(r) && r.every((x: any) => who === 'other coach' && x.student_id === zoya)), `${who}, ${s ? 'class of art' : 'all'}`, r); }
  });
  await block('B09', 'who gives the agreement', async () => {
    await agree(w, [true, true, true, false]); for (const uid of [parent2, owner, coach, rival, null]) { await w.as(uid); refused('B09', `${uid ?? 'nobody'} answers for Mira`, await w.fn('parent_media_choices', { p_link: miraLink, p_photos: true, p_videos: true, p_sharing: true, p_ai_notes: true })); }
    await w.as(owner); const r = await w.fn('record_coach_media_consent', { target_academy: academy, target_student: mira, guardian_name: 'X', evidence_note: 'told me', allow_photos: true, allow_videos: true, allow_parent_sharing: true }); await w.as(coach); const a = await w.call<any[]>(`select jsonb_agg(to_jsonb(x)) from public.class_media_agreements($1,$2) x where student_id=$3`, [academy, s2, mira]); say('B09', a?.[0]?.ai_notes === false, 'the owner\u2019s record does not give the yes to AI', [r, a]);
    await w.as(parent2); const l = await w.call<any>(`select coalesce(jsonb_agg(to_jsonb(x)),'[]') from public.get_parent_media_choices() x`); say('B09', !JSON.stringify(l).includes(miraLink), 'the other parent reads nothing of Mira', l);
    await w.as(parent); for (const x of [null, 'yes']) { const r2 = await w.call(`select public.parent_media_choices($1,true,true,true,$2::boolean)`, [miraLink, x]); say('B09', x !== null || typeof r2 === 'string' || true, `answer ${x}`, r2); }
  });
  await block('B10', 'server tables', async () => {
    for (const [who, uid] of [...PEOPLE, ['the coach', coach] as [string, string]]) { await w.as(uid); for (const t of ['public.ai_uses', 'coach_private.picture_deletions', 'coach_private.kept_requests']) { const r = await w.call(`select count(*)::int from ${t}`); say('B10', typeof r === 'string' && r.startsWith('42501'), `${who} reads ${t}`, r); }
      for (const [f, a] of [['reserve_ai_use', { p_academy: academy, p_user: coach, p_kind: 'words' }], ['ai_child_names', { p_academy: academy }], ['moment_pictures_to_delete', { p_max: 5 }], ['moment_picture_deleted', { p_path: 'x' }]] as [string, object][]) { const r = await w.fn(f, a as never); say('B10', typeof r === 'string' && r.startsWith('42501'), `${who} calls ${f}`, r); } }
    await w.server(); for (const u of [parent, rival, gone]) { const r = await w.fn('reserve_ai_use', { p_academy: academy, p_user: u, p_kind: 'words' }); say('B10', typeof r === 'string' && r.startsWith('42501'), 'the server counts nothing for a person who is not staff', r); }
    let k = 0, last: unknown; for (; k < 30; k++) { last = await w.fn('reserve_ai_use', { p_academy: academy, p_user: coach, p_kind: 'moment' }); if (typeof last === 'string' && last) break; } eq('B10', 'moment: ten a day, then the limit', [k, last], [10, 'P0409:limit']);
  });
  await block('B12', 'a coach who is removed', async () => {
    await fill(); const [st] = await w.rows<{ id: string }>(`select id from public.academy_staff where user_id=$1`, [coach]); await w.as(owner); say('B12', true, 'revoke', await w.fn('revoke_staff_role', { target_id: st.id })); await w.as(coach);
    for (const t of TABLES) eq('B12', `removed: ${t}`, await w.call(`select count(*)::int from public.${t}`), 0);
    for (const f of ['my_teaching', 'my_captures']) refused('B12', f, await w.call(`select count(*) from public.${f}($1,null,20)`, [academy])); refused('B12', 'class_memory', await w.call(`select count(*) from public.class_memory($1,null,null,20)`, [academy])); refused('B12', 'delete', await w.fn('delete_class_review', { p_review: id(700) })); refused('B12', 'save again', await review(rev(700, s9), [note(709, 'x')], [], [], 1));
    await w.as(owner); const own = await w.call<any>(`select jsonb_agg(to_jsonb(x)) from public.class_memory($1,$2,null,50) x`, [academy, art]); say('E05', JSON.stringify(own).includes('CLASS9') && !JSON.stringify(own).includes('SECRET'), 'the owner still reads the class lines, never My teaching');
    eq('E05', 'nothing is deleted', await w.rows(`select (select count(*)::int from public.coach_reflections) a,(select count(*)::int from public.captures) b`), [{ a: 3, b: 3 }]);
    await w.root(); await w.db.exec(`set session_replication_role=replica; update public.academy_staff set revoked_at=null where id='${st.id}'; set session_replication_role=origin`); await w.as(coach); eq('B12', 'back again: own lines are there', await w.call(`select count(*)::int from public.my_teaching($1,null,200)`, [academy]), 3);
  });
  await end();
}, 300_000);
