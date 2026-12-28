// The shapes lanes C to G build on (src/contracts/classReview.ts) and the database agree: key of an activity, limits, hints, arguments of every function.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTIVITY_KEY, CLASS_REVIEW_CODES, CLASS_REVIEW_HINTS, CLASS_REVIEW_LIMITS, libraryActivityKey, ownActivityKey, type ClassReviewFunctions, type ClassReviewServerFunctions } from '../src/contracts/classReview';
import { v66World, type World } from './v66-database';

let w: World; beforeAll(async () => { w = await v66World(); await w.root(); }, 120_000); afterAll(async () => { await w?.db.close(); });
describe('activity_key', () => {
  it('one activity typed in different ways is one', () => { for (const n of ['Beam walk', ' beam  walk. ', 'BEAM-WALK', 'Ｂeam walk!']) expect(ownActivityKey(n)).toBe('own:beam walk'); expect(ownActivityKey('सा रे गा')).toBe('own:सा रे गा'); expect(ownActivityKey('Kabir’s game')).toBe('own:kabir s game'); });
  it('nothing is left of signs alone', () => { for (const n of ['', '  ', '!!!', '🎉']) expect(ownActivityKey(n)).toBeNull(); });
  it('phone and database take the same keys', async () => {
    const good = [libraryActivityKey('drawing', 'shapes-to-characters', 0), libraryActivityKey('martial_arts', 'a', 12), ownActivityKey('Beam walk')!, ownActivityKey('x'.repeat(300))!, ownActivityKey('क'.repeat(300))!, 'own:x'], bad = ['', 'own:', 'own: x', 'own:x ', 'own:a\nb', 'beam', 'lib:drawing:shapes', 'lib:Drawing:shapes:1', 'lib:drawing:shapes:100', `own:${'x'.repeat(121)}`, 'own:a\u0007b', ' own:x'];
    for (const [keys, ok] of [[good, true], [bad, false]] as const) for (const k of keys) expect([k.slice(0, 40), ACTIVITY_KEY.test(k), (await w.rows<{ v: boolean }>('select coach_private.v66_activity($1) v', [k]))[0].v]).toEqual([k.slice(0, 40), ok, ok]);
  });
});
it('every function has the arguments the contract names, in the same order', async () => {
  const args: Record<keyof ClassReviewFunctions | keyof ClassReviewServerFunctions, string[]> = {
    save_class_review: ['p_review', 'p_lines', 'p_skills', 'p_reflections', 'p_expected_revision'], save_capture: ['p_capture', 'p_lines', 'p_skills', 'p_reflections'], change_capture: ['p_capture', 'p_title', 'p_words', 'p_has_sound', 'p_expected_revision'], delete_class_review: ['p_review'], delete_capture: ['p_capture'], set_activity_done: ['p_session', 'p_activity', 'p_name', 'p_done'],
    class_memory: ['p_academy', 'p_batch', 'p_before', 'p_limit'], student_memory: ['p_academy', 'p_student', 'p_before', 'p_limit'], my_teaching: ['p_academy', 'p_before', 'p_limit'], my_captures: ['p_academy', 'p_before', 'p_limit'], class_media_agreements: ['p_academy', 'p_session'], parent_media_choices: ['p_link', 'p_photos', 'p_videos', 'p_sharing', 'p_ai_notes'], get_parent_media_choices: [],
    prepare_moment_picture: ['p_capture', 'p_media', 'p_student', 'p_bytes'], share_moment_picture: ['p_request', 'p_capture', 'p_media', 'p_student', 'p_caption'], withdraw_moment_picture: ['p_share'], reserve_ai_use: ['p_academy', 'p_user', 'p_kind'], ai_child_names: ['p_academy'], moment_pictures_to_delete: ['p_max'], moment_picture_deleted: ['p_path'] };
  const got = await w.rows<{ n: string; a: string[] | null; c: number }>(`select p.proname n, p.proargnames[1:p.pronargs] a, count(*) over (partition by p.proname)::int c from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = any($1)`, [Object.keys(args)]);
  expect(Object.fromEntries(got.map(x => [x.n, x.a ?? []]))).toEqual(args); expect(got.every(x => x.c === 1)).toBe(true);
});
it('every hint has the code the database gives with it', async () => {
  for (const h of CLASS_REVIEW_HINTS.filter(x => x !== 'owner')) { await w.db.exec('begin'); const r = await w.call('select coach_private.v66_refuse($1)', [h]); await w.db.exec('rollback'); expect(r).toBe(`${CLASS_REVIEW_CODES[h]}:${h}`); }
});
it('the lengths in the contract are those of the tables', async () => {
  const L = CLASS_REVIEW_LIMITS, most = Object.fromEntries((await w.rows<{ k: string; d: string }>(`select conrelid::regclass::text || '.' || (select attname from pg_attribute where attrelid = conrelid and attnum = conkey[1]) k, pg_get_constraintdef(oid) d from pg_constraint where contype = 'c' and cardinality(conkey) = 1 and conrelid::regclass::text in ('class_reviews','captures','class_notes','class_note_skills','coach_reflections','moment_shares') and pg_get_constraintdef(oid) ~ '<='`)).map(x => [x.k, Number(x.d.match(/<= (\d+)/)![1])]));
  expect(most).toMatchObject({ 'class_notes.body': L.body, 'class_notes.quote': L.quote, 'coach_reflections.body': L.body, 'coach_reflections.quote': L.quote, 'coach_reflections.theme': L.theme, 'captures.title': L.title, 'captures.words': L.words, 'moment_shares.caption': L.caption, 'class_reviews.topic': L.topic, 'class_reviews.lesson': L.lesson, 'class_reviews.course_week': L.courseWeek, 'class_reviews.course_month': L.courseMonth,
    'class_notes.activity_name': L.activityName, 'class_notes.activity_key': L.activityKey, 'class_note_skills.skill': L.skill, 'class_reviews.seconds': L.seconds });
});
