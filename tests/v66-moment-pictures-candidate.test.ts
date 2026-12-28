// Coach Plus V6.6, section 12 line 9: a picture reaches only the right parent, and is gone when it is taken back or the agreement ends (10-V6.6-CHANGES.md 4.6, 6.6).
// Disposable in-memory database with every live file, fictional data. Storage is only its table here: deleting the file itself is the Edge Function's.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { SharedPictureCard } from '../src/contracts/classReview';
import { academy, admin, art, clay, coach, dev, id, kabir, kabirLink, mira, mira2, miraLink, other, owner, parent, parent2, rival, s2, tara, v66World, type World } from './v66-database';

let w: World;
const [cap, media, share, cap2, media2, share2] = [1, 2, 3, 4, 5, 6].map(id), BUCKET = 'parentplus-class-media', BYTES = 1234;
beforeAll(async () => { w = await v66World(); }, 120_000);
beforeEach(async () => { await w.db.exec('begin'); await w.as(owner); }); afterEach(async () => { await w.db.exec('rollback; reset role'); }); afterAll(async () => { await w?.db.close(); });
const agree = async (photos = true, videos = true, sharing = true, who = parent, link = miraLink) => { await w.as(who); expect(await w.fn('parent_media_choices', { p_link: link, p_photos: photos, p_videos: videos, p_sharing: sharing, p_ai_notes: false })).toBe(''); await w.as(owner); };
const keep = (c = cap, more: object = {}) => w.fn('save_capture', { p_capture: { id: c, academy, session: s2, mode: 'photo', purpose: 'class', title: 'Green', words: 'Mixed green', activity_key: 'own:colour table', activity_name: 'Colour table', ...more }, p_lines: [], p_skills: [], p_reflections: [] });
const prepare = (student: string | null = mira, c = cap, m = media, bytes: number | null = BYTES) => w.fn<string>('prepare_moment_picture', { p_capture: c, p_media: m, p_student: student, p_bytes: bytes });
/** What the app's upload does: the storage row, under the storage rules, as the signed-in person. */
const upload = async (path: string, { size = BYTES, type = 'image/jpeg' } = {}) => (await w.call<string | undefined>(`insert into storage.objects(bucket_id, name, metadata) values ($1, $2, $3::jsonb)`, [BUCKET, path, JSON.stringify({ mimetype: type, size })])) ?? path;
const send = (student: string | null = mira, caption = 'Mixed green all alone', { c = cap, m = media, s = share } = {}) => w.fn('share_moment_picture', { p_request: s, p_capture: c, p_media: m, p_student: student, p_caption: caption });
const take = (s = share) => w.fn('withdraw_moment_picture', { p_share: s });
const shared = async (student: string | null = mira, caption?: string) => { await agree(); await keep(cap, student ? { students: [student] } : {}); await upload(await prepare(student)); const r = await send(student, caption); expect(r).toMatchObject({ id: share }); return r; };
type Feed = { id: string; snapshot: { note: string; media_ids: string[]; moment?: SharedPictureCard } };
const feed = async (who: string) => { await w.as(who); const r = await w.call<Feed[]>(`select coalesce(jsonb_agg(to_jsonb(f)), '[]') from public.parent_feedback_feed f`); return r; };
/** The picture as a parent's app asks for it: the row, then a link, which storage gives only for a file the caller may read. */
const sees = async (who: string) => { await w.as(who); return [await w.call('select count(*)::int from public.class_media'), await w.call(`select count(*)::int from storage.objects where bucket_id = $1`, [BUCKET])]; };
const due = async () => { await w.server(); return (await w.call<string[]>(`select coalesce(array_agg(x), '{}') from public.moment_pictures_to_delete(200) x`)); };
const closed = async () => { expect(await feed(parent)).toEqual([]); expect(await sees(parent)).toEqual([0, 0]); expect(await w.rows('select withdrawn_at is not null w from public.moment_shares')).toEqual([{ w: true }]); expect(await due()).toEqual([`${academy}/${s2}/${media}.jpg`]); };

describe('a picture for one parent', () => {
  it('reaches that parent with the caption and the card, and nobody else', async () => {
    const r = await shared(); expect(r).toMatchObject({ parents: 1, observation: expect.any(String) }); const [f] = await feed(parent); expect(f.snapshot).toMatchObject({ note: 'Mixed green all alone', media_ids: [media], moment: { share, activity: 'Colour table', class_name: 'Little Artists', coach_name: 'Fictional Person 1', class_at: expect.any(String) } });
    expect(await sees(parent)).toEqual([1, 1]); expect(await feed(parent2)).toEqual([]); expect(await sees(parent2)).toEqual([0, 0]); expect(await w.as(null)).toBeUndefined(); expect(await w.call(`select count(*)::int from storage.objects where bucket_id = $1`, [BUCKET])).toBe(0);
    expect(await w.rows('select student_id, capture_id, media_id, activity_name, caption, from_video, withdrawn_at from public.moment_shares')).toEqual([{ student_id: mira, capture_id: cap, media_id: media, activity_name: 'Colour table', caption: 'Mixed green all alone', from_video: false, withdrawn_at: null }]);
  });
  it('the parent may react as to any message', async () => { await shared(); const [f] = await feed(parent); await w.call(`select public.react_to_feedback($1, 'thanks')`, [f.id]); expect(await w.rows('select reaction from public.feedback_reactions')).toEqual([{ reaction: 'thanks' }]); });
  it('the same tap twice is one picture; the number used for something else is refused; a second picture of one recording too', async () => {
    const r = await shared(); expect(await send()).toEqual(r); expect(await send(mira, 'Another caption')).toBe('P0409:different'); expect(await send(mira, 'Again', { s: share2 })).toBe('P0409:different'); expect(await prepare(mira, cap, media2)).toBe('P0409:different'); expect(await w.rows('select 1 from public.parent_feedback_handoffs')).toHaveLength(1);
  });
  it('needs the parent\u2019s yes to photos and to sharing, and for a still of a video also to videos, at both steps', async () => {
    await agree(); await keep(cap, { students: [mira] }); await agree(false, false, false); expect(await prepare()).toBe('42501:agreement'); await agree(true, true, false); expect(await prepare()).toBe('42501:agreement'); await agree(false, true, true); expect(await prepare()).toBe('42501:agreement'); await agree(true, false, true); expect(await prepare()).toMatch(/\.jpg$/);
    await agree(true, true, true); await keep(cap2, { mode: 'video', students: [mira] }); await agree(true, false, true); expect(await prepare(mira, cap2, media2)).toBe('42501:agreement');
    await upload(`${academy}/${s2}/${media}.jpg`); await agree(true, true, false); expect(await send()).toBe('42501:agreement'); expect(await feed(parent)).toEqual([]);
  });
  it('a child of another class date, two children or a caption that names another child do not go', async () => {
    await agree(); await keep(cap, { students: [mira] }); for (const x of [dev, tara]) expect(await prepare(x)).toBe('22023:one_child'); await upload(await prepare()); for (const caption of ['Mira and Kabir mixed green', 'Better than kabir', 'Next to Kabir Sen']) expect(await send(mira, caption)).toMatch(/^(22023|P0409):/);
    for (const caption of ['', ' ', 'x'.repeat(141), null]) expect(await send(mira, caption as string)).toBe('22023:form'); expect(await w.rows('select 1 from public.observations')).toHaveLength(0); expect(await send(mira, 'Mira mixed green')).toMatchObject({ parents: 1 });
  });
  it('two children who can be seen, or a child the coach did not name, do not go: exactly the one of the recording, or nobody', async () => {
    await agree(); await agree(true, true, true, parent2, kabirLink); await keep(cap, { students: [mira, kabir] }); for (const x of [mira, kabir, null]) expect(await prepare(x)).toBe('22023:one_child'); await keep(cap2, { students: [mira] }); for (const x of [kabir, null]) expect(await prepare(x, cap2)).toBe('22023:one_child');
    await keep(id(7)); expect(await prepare(mira, id(7))).toBe('22023:one_child'); expect(await prepare(null, id(7))).toMatch(/jpg$/); expect(await w.rows('select 1 from public.class_media')).toHaveLength(1);
  });
  it('a class that was cancelled: refused before anything is uploaded, and again when it is sent', async () => {
    const cancel = async (status: string) => { await w.root(); await w.db.exec(`set session_replication_role = replica; update public.class_sessions set status='${status}' where id='${s2}'; set session_replication_role = origin`); await w.as(owner); };
    await agree(); await keep(cap, { students: [mira] }); await cancel('cancelled'); expect(await prepare()).toBe('P0409:cancelled'); await cancel('scheduled'); await upload(await prepare()); await cancel('cancelled'); expect(await send()).toBe('P0409:cancelled');
  });
  it('is refused when no parent of the child is connected: nothing waits in the cloud', async () => { await w.fn('record_coach_media_consent', { target_academy: academy, target_student: mira2, guardian_name: 'P', evidence_note: 'On paper', allow_photos: true, allow_videos: true, allow_parent_sharing: true }); await keep(cap, { students: [mira2] }); expect(await prepare(mira2)).toBe('P0409:not_connected'); expect(await w.rows('select 1 from public.class_media')).toHaveLength(0); });
  it('comes only from a photo or a video of a class, not from a sound, a PDF or a recording without a class', async () => { await agree(); for (const [i, more] of [{ mode: 'audio' }, { mode: 'file' }, { mode: 'text' }, { session: null, purpose: 'keep' }].entries()) { await keep(id(70 + i), more); expect(await prepare(mira, id(70 + i), id(80 + i))).toBe('22023:form'); } });
  it('is a JPEG of at most 5 MB, uploaded once to its own place, and must have arrived', async () => {
    await agree(); await keep(cap, { students: [mira] }); for (const b of [0, 5_242_881, null]) expect(await prepare(mira, cap, media, b)).toBe('22023:form'); const path = await prepare(); expect(path).toBe(`${academy}/${s2}/${media}.jpg`); expect(await prepare()).toBe(path); expect(await send()).toBe('P0409:upload'); expect(await upload(path.replace(media, media2))).toBe('42501:');
    await w.as(coach); expect(await upload(path)).toBe('42501:'); await w.as(owner); expect(await upload(path, { size: 99 })).toBe(path); expect(await send()).toBe('P0409:upload');
  });
  it('a name of an activity that names another child stays away from the card', async () => { await agree(); await keep(cap, { students: [mira], activity_name: 'Kabir\u2019s game', activity_key: 'own:kabir s game' }); await upload(await prepare()); await send(); expect((await feed(parent))[0].snapshot.moment).toMatchObject({ activity: null }); });
  it('only the owner shares, for now (V6-GAP-26)', async () => {
    await agree(); for (const u of [coach, admin]) { await w.as(u); const c = id(u === coach ? 91 : 92); await keep(c, { students: [mira] }); expect(await prepare(mira, c)).toBe('42501:owner'); } await w.as(owner); await keep(cap, { students: [mira] }); await upload(await prepare()); for (const u of [coach, other, rival, parent]) { await w.as(u); expect(await send()).toBe('42501:access'); expect(await take()).toBe('42501:access'); expect(await prepare()).toBe('42501:access'); } await w.as(null); expect(await send()).toBe('42501:');
  });
});

describe('a picture with no child in it', () => {
  it('goes to every connected parent of the children who were in the class and still are', async () => {
    await shared(null, 'The colour table'); for (const p of [parent, parent2]) { expect((await feed(p)).map(f => f.snapshot.note)).toEqual(['The colour table']); expect(await sees(p)).toEqual([1, 1]); } expect(await w.rows('select student_id from public.moment_shares')).toEqual([{ student_id: null }]); expect(await w.rows('select subject_ids, no_child from public.class_media')).toEqual([{ subject_ids: [], no_child: true }]);
  });
  it('not to a family whose connection ended, nor to a child who was there that day and is in another class now', async () => {
    await w.as(owner); await w.call('select public.disconnect_parent_link($1)', [miraLink]); await keep(); await upload(await prepare(null)); expect(await send(null, 'The colour table')).toMatchObject({ parents: 1 }); expect(await w.rows('select student_id, state from public.parent_feedback_handoffs')).toEqual([{ student_id: kabir, state: 'available_to_parent' }]);
    await w.root(); await w.db.exec(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ('${academy}','${kabir}','${clay}',current_date-9); update public.enrolments set ends_on=current_date-1 where student_id='${kabir}' and batch_id='${art}'`); await w.as(owner); await keep(cap2); expect(await prepare(null, cap2, media2)).toBe('P0409:not_connected');
  });
  it('names no child at all', async () => { await agree(); await keep(); await upload(await prepare(null)); expect(await send(null, 'Mira at the colour table')).toMatch(/^(22023|P0409):/); });
  it('not to the family of a child who is archived: neither one shared before nor a new one; the others keep theirs', async () => {
    await shared(null, 'The colour table'); await w.as(owner); await w.call('select public.archive_student($1)', [mira]); expect(await sees(parent)).toEqual([0, 0]); expect(await sees(parent2)).toEqual([1, 1]); expect(await due()).toEqual([]); await w.as(owner); await keep(cap2); await upload(await prepare(null, cap2, media2)); expect(await send(null, 'Once more', { c: cap2, m: media2, s: share2 })).toMatchObject({ parents: 1 });
    await w.call('select public.archive_student($1)', [kabir]); expect(await due()).toHaveLength(2);
  });
  it('stays for the others when one family leaves, and closes with the last one', async () => {
    await shared(null, 'The colour table'); await w.as(owner); await w.call('select public.disconnect_parent_link($1)', [miraLink]); expect(await feed(parent)).toEqual([]); expect(await sees(parent)).toEqual([0, 0]); expect(await sees(parent2)).toEqual([1, 1]); expect(await due()).toEqual([]);
    await w.as(owner); await w.call('select public.disconnect_parent_link($1)', [kabirLink]); await closed();
  });
  it('no other class media may be without a child', async () => { await w.root(); expect(await w.call(`insert into public.class_media(id,academy_id,session_id,subject_ids,kind,object_path,content_type,byte_size,created_by) values ('${media}','${academy}','${s2}','{}','photo','x','image/jpeg',1,'${owner}')`)).toBe('23514:'); await w.as(owner); expect(await w.call(`select public.prepare_class_media($1,$2,$3,'{}','photo','image/jpeg',10)`, [academy, s2, media])).toBe('42501:'); });
});

describe('gone again', () => {
  it('taken back: feed, picture and file rule end at once, the file is on the list until storage deleted it', async () => {
    await shared(); await w.as(owner); const r = await take(); expect(r).toMatchObject({ id: share, withdrawn_at: expect.any(String) }); expect(await take()).toEqual(r); await closed(); expect(await due()).toHaveLength(1); // no answer from storage: it stays
    await w.root(); await w.db.exec(`delete from storage.objects where bucket_id='${BUCKET}'`); await w.server(); expect(await w.fn('moment_picture_deleted', { p_path: `${academy}/${s2}/${media}.jpg` })).toBe(''); expect(await due()).toEqual([]); expect(await w.rows('select media_id, file_deleted_at is not null gone, caption from public.moment_shares')).toEqual([{ media_id: null, gone: true, caption: 'Mixed green all alone' }]); expect(await w.rows('select 1 from public.class_media')).toHaveLength(0);
  });
  it('a late repeat of the tap does not say "shared" once it was taken back', async () => { await shared(); await w.as(owner); await take(); expect(await send()).toBe('P0409:deleted'); });
  it.each([['photos', [false, true, true]], ['sharing', [true, true, false]]] as const)('the yes to %s withdrawn', async (_, a) => { await shared(); await agree(...a); await closed(); });
  it('the yes to videos withdrawn: only a still of a video goes', async () => {
    await agree(); await keep(cap, { students: [mira] }); await upload(await prepare()); await send(); await keep(cap2, { mode: 'video', students: [mira] }); await upload(await prepare(mira, cap2, media2)); await send(mira, 'From the film', { c: cap2, m: media2, s: share2 }); await agree(true, false, true);
    expect((await feed(parent)).map(f => f.snapshot.note)).toEqual(['Mixed green all alone']); expect(await due()).toEqual([`${academy}/${s2}/${media2}.jpg`]);
  });
  it('withdrawn through the older screen of parent or coach', async () => { await shared(); await w.as(parent); await w.call('select public.parent_media_permission($1, true, true, false)', [miraLink]); await closed(); });
  it('the coach records that the parent said no', async () => { await shared(); await w.as(owner); await w.fn('record_coach_media_consent', { target_academy: academy, target_student: mira, guardian_name: 'P', evidence_note: 'Told me', allow_photos: false, allow_videos: false, allow_parent_sharing: false }); await closed(); });
  it('the connection ended', async () => { await shared(); await w.as(owner); await w.call('select public.disconnect_parent_link($1)', [miraLink]); await closed(); });
  it('the child left the academy', async () => { await shared(); await w.root(); await w.db.exec(`update public.enrolments set ends_on = current_date - 1 where student_id='${mira}'`); await closed(); });
  it('cancelled as an ordinary message', async () => { await shared(); await w.as(owner); await w.call('select public.cancel_parent_feedback($1, (select id from public.parent_feedback_handoffs))', [academy]); await closed(); });
  it('the child archived: the parent sees nothing at once, the next run lists the file, and it does not come back with the child', async () => { await shared(); await w.as(owner); await w.call('select public.archive_student($1)', [mira]); expect(await sees(parent)).toEqual([0, 0]); expect(await due()).toHaveLength(1); await closed(); await w.as(owner); await w.call('select public.restore_student($1)', [mira]); expect(await sees(parent)).toEqual([0, 0]); });
  it('a planned last day that has passed: the next run lists the file, nobody has to open a screen', async () => { await shared(); await w.root(); await w.db.exec(`set session_replication_role = replica; update public.enrolments set ends_on = current_date - 1 where student_id='${mira}'; set session_replication_role = origin`); expect(await sees(parent)).toEqual([0, 0]); expect(await due()).toHaveLength(1); });
  it('the message was changed and sent again without the picture, the earlier copy cancelled: the picture goes, the words stay', async () => {
    const { observation } = await shared() as { observation: string }; await w.as(owner); await w.call(`select (public.save_observation($1,$2,1,$3,$4,'student',$5,'Another day','recorded')).id`, [academy, observation, art, s2, [mira]]); await w.call('select * from public.queue_parent_feedback($1,$2,2,$3,$4,$5)', [academy, observation, id(62), [mira], []]); await w.call(`select public.cancel_parent_feedback($1, (select id from public.parent_feedback_handoffs where observation_revision = 1))`, [academy]);
    expect((await feed(parent)).map(f => f.snapshot.note)).toEqual(['Another day']); expect(await due()).toHaveLength(1);
  });
  it('the media row deleted by hand first: the file is still listed', async () => { await shared(); await w.root(); await w.db.exec('delete from public.class_media'); expect(await due()).toEqual([`${academy}/${s2}/${media}.jpg`]); });
  it('a recording cannot be deleted while its picture is out, and can afterwards', async () => { await shared(); await w.as(owner); expect(await w.fn('delete_capture', { p_capture: cap })).toBe('P0409:shared'); await take(); expect(await w.fn('delete_capture', { p_capture: cap })).toEqual({ id: cap }); expect(await w.rows('select capture_id from public.moment_shares')).toEqual([{ capture_id: null }]); });
  it('deleting the review says how many pictures of the class are out, and leaves them', async () => { await shared(); await w.as(owner); await w.fn('save_class_review', { p_review: { id: id(50), session: s2, mode: 'taps', aim: 'yes' }, p_lines: [], p_skills: [], p_reflections: [], p_expected_revision: 0 }); expect(await w.fn('delete_class_review', { p_review: id(50) })).toEqual({ id: id(50), pictures: 1 }); expect(await sees(parent)).toEqual([1, 1]); });
  it('uploaded and never shared: on the list after an hour, not before; the same for one that never arrived', async () => {
    await agree(); await keep(cap, { students: [mira] }); await upload(await prepare()); await keep(cap2, { students: [mira] }); await prepare(mira, cap2, media2); expect(await due()).toEqual([]); await w.root(); await w.db.exec(`update public.class_media set created_at = now() - interval '61 minutes'`); expect((await due()).sort()).toEqual([media, media2].map(m => `${academy}/${s2}/${m}.jpg`)); await w.as(owner); expect(await send()).toBe('P0409:upload');
  });
  it('a removed child or share leaves no file behind', async () => { await shared(); await w.root(); await w.db.exec(`delete from public.moment_shares`); expect(await due()).toEqual([`${academy}/${s2}/${media}.jpg`]); });
});

describe('only by its own way', () => {
  const observe = (n: number) => w.call(`select (public.save_observation($1,$2,0,$3,$4,'student',$5,'A fine day','recorded')).id`, [academy, id(n), art, s2, [mira]]);
  it('a shared picture cannot be put into another message, so taken back is true everywhere', async () => { await shared(); await w.as(owner); await observe(60); expect(await w.call(`select * from public.queue_parent_feedback($1,$2,1,$3,$4,$5)`, [academy, id(60), id(61), [mira], [media]])).toBe('42501:'); });
  it('photos of the older class media screen go as before, and never on the list', async () => {
    await agree(); const path = await w.call<string>(`select public.prepare_class_media($1,$2,$3,$4,'photo','image/jpeg',$5)`, [academy, s2, media2, [mira], BYTES]); await upload(path); expect(await w.call('select public.finish_class_media($1,$2)', [academy, media2])).toBe(media2); await observe(60); expect(await w.call(`select * from public.queue_parent_feedback($1,$2,1,$3,$4,$5)`, [academy, id(60), id(61), [mira], [media2]])).toMatch(/^[0-9a-f-]{36}$/);
    expect(await sees(parent)).toEqual([1, 1]); await agree(false, false, false); expect(await sees(parent)).toEqual([0, 0]); await w.root(); await w.db.exec(`update public.class_media set created_at = now() - interval '9 days'`); expect(await due()).toEqual([]); expect(await w.rows('select state from public.class_media')).toEqual([{ state: 'ready' }]);
  });
  it('the list is the server\u2019s alone, and takes only a path that is on it', async () => { for (const u of [owner, null]) { await w.as(u); expect(await w.call('select * from public.moment_pictures_to_delete(1)')).toBe('42501:'); expect(await w.fn('moment_picture_deleted', { p_path: 'x' })).toBe('42501:'); } await shared(); await w.server(); await w.fn('moment_picture_deleted', { p_path: `${academy}/${s2}/${media}.jpg` }); expect(await sees(parent)).toEqual([1, 1]); });
});
