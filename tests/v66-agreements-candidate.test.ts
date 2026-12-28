// Coach Plus V6.6, 10-V6.6-CHANGES.md 4.6 and 6.6: what each parent agreed to, the new yes to AI notes, and that no photo or video is kept with a child whose parent did not agree; and how often a coach may use AI (6.4).
// Disposable in-memory database with every live file, fictional data.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AI_USES_A_DAY, type MediaAgreementRow, type ParentMediaChoicesRow } from '../src/contracts/classReview';
import { academy, admin, c3, coach, dev, elsewhere, gone, id, kabir, kabirLink, mira, mira2, miraLink, other, owner, parent, parent2, rival, s2, s9, v66World, zoya, type World } from './v66-database';

let w: World;
beforeAll(async () => { w = await v66World(); }, 120_000);
beforeEach(async () => { await w.db.exec('begin'); }); afterEach(async () => { await w.db.exec('rollback; reset role'); }); afterAll(async () => { await w?.db.close(); });
const said = (photos: boolean, videos: boolean, sharing: boolean, ai: boolean | null = false, p_link = miraLink) => w.fn('parent_media_choices', { p_link, p_photos: photos, p_videos: videos, p_sharing: sharing, p_ai_notes: ai });
const attest = (child: string, photos: boolean, videos: boolean, sharing: boolean) => w.fn('record_coach_media_consent', { target_academy: academy, target_student: child, guardian_name: 'Fictional Parent', evidence_note: 'On paper', allow_photos: photos, allow_videos: videos, allow_parent_sharing: sharing });
const asked = async (session: string | null = s2, a = academy): Promise<Record<string, string> | string> => { const r = await w.call<MediaAgreementRow[] | string>(`select coalesce(jsonb_agg(to_jsonb(x)), '[]') from public.class_media_agreements($1, $2) x`, [a, session]); return typeof r === 'string' ? r : Object.fromEntries(r.map(x => [x.student_id.slice(-2), [x.photos && 'photos', x.videos && 'videos', x.sharing && 'sharing', x.ai_notes && 'ai'].filter(Boolean).join(' ')])); };
const keep = (n: number, mode: string, more: object = {}, lines: object[] = []) => w.fn('save_capture', { p_capture: { id: id(n), academy, session: s2, mode, purpose: 'class', title: 'A moment', words: 'On the beam', ...more }, p_lines: lines, p_skills: [], p_reflections: [] });

describe('the parent\u2019s answers', () => {
  it('five answers in one save, read back by the parent and as yes or no by the coach of the class', async () => {
    await w.as(parent); expect(await said(true, false, true, true)).toBe(''); expect(await w.call<ParentMediaChoicesRow>('select to_jsonb(x) from public.get_parent_media_choices() x')).toMatchObject({ link_id: miraLink, allow_photos: true, allow_videos: false, allow_parent_sharing: true, allow_ai_notes: true, source: 'parent_account' });
    await w.as(coach); expect(await asked()).toEqual({ 31: 'photos sharing ai', 32: '', 33: '' });
  });
  it('nobody has agreed to AI before a parent says so, and a parent can take it back', async () => {
    await w.as(parent); await w.call('select public.parent_media_permission($1, true, true, true)', [miraLink]); await w.as(coach); expect(await asked()).toMatchObject({ 31: 'photos videos sharing' });
    await w.as(parent); await said(true, true, true, true); await said(true, true, true, false); await w.as(coach); expect(await asked()).toMatchObject({ 31: 'photos videos sharing' });
  });
  it('an older app that asks only three questions puts AI back to no', async () => { await w.as(parent); await said(true, true, true, true); await w.call('select public.parent_media_permission($1, true, true, true)', [miraLink]); await w.as(coach); expect(await asked()).toMatchObject({ 31: 'photos videos sharing' }); });
  it('a coach\u2019s own entry neither gives nor takes the yes to AI', async () => {
    await w.as(owner); await attest(mira2, true, true, true); await w.as(parent); await said(true, true, true, true); await w.as(owner); await attest(mira, true, false, true); await w.as(coach); expect(await asked()).toMatchObject({ 31: 'photos sharing ai', 32: 'photos videos sharing' });
    await w.root(); expect(await w.call(`update public.coach_media_consent_events set allow_ai_notes = true where student_id = '${mira2}'`)).toBe('23514:');
  });
  it('with the connection the answers end, the one about AI too', async () => { await w.as(parent); await said(true, true, true, true); await w.as(owner); await w.call('select public.disconnect_parent_link($1)', [miraLink]); await w.as(coach); expect(await asked()).toMatchObject({ 31: '' }); });
  it('only for one\u2019s own child, and only with every answer given', async () => { await w.as(parent); expect(await said(true, true, true, true, kabirLink)).toBe('42501:'); expect(await said(true, true, true, null)).toBe('22023:form'); for (const u of [owner, coach, null]) { await w.as(u); expect(await said(true, true, true, true)).toBe('42501:'); } });
});

describe('class_media_agreements', () => {
  it('names the children of that class date: one who left counts for then, one who joined later does not', async () => { await w.as(coach); expect(Object.keys(await asked(s9) as object).sort()).toEqual(['31', '32', '33', '34']); expect(Object.keys(await asked(s2) as object).sort()).toEqual(['31', '32', '33']); });
  it('without a class: the children the caller teaches', async () => { await w.as(coach); expect(Object.keys(await asked(null) as object).sort()).toEqual([mira, mira2, kabir, dev].map(x => x.slice(-2)).sort()); for (const u of [owner, admin]) { await w.as(u); expect(Object.keys(await asked(null) as object)).toHaveLength(6); } });
  it('is refused for a class of others, and the agreements themselves stay closed to a coach', async () => {
    await w.as(coach); expect(await asked(c3)).toBe('42501:access'); expect(await asked(s2, elsewhere)).toBe('42501:access'); for (const u of [gone, rival, parent]) { await w.as(u); expect(await asked()).toBe('42501:access'); expect(await asked(null)).toBe('42501:access'); } await w.as(other); expect(await asked()).toBe('42501:access');
    await w.as(parent); await said(true, true, true, true); for (const [u, n] of [[owner, 1], [coach, 0], [admin, 0], [parent2, 0]] as const) { await w.as(u); expect(await w.call('select count(*)::int from public.coach_media_consents')).toBe(n); }
  });
});

describe('a photo or video with a child', () => {
  const line = (n: number, student: string) => ({ id: id(n), section: 'student', student, body: 'Walked the beam', source: 'ai_saw' });
  it('is kept only when that parent agreed to photos, or to videos', async () => {
    await w.as(parent); await said(true, false, false); await w.as(coach); expect(await keep(1, 'photo', { students: [mira] })).toMatchObject({ state: 'alone' }); expect(await keep(2, 'video', { students: [mira] })).toBe('42501:agreement'); expect(await keep(2, 'photo', { students: [mira, kabir] })).toBe('42501:agreement');
    expect(await keep(2, 'photo', { purpose: 'student', students: [kabir] })).toBe('42501:agreement'); expect(await keep(2, 'photo', { students: [mira] }, [line(12, kabir)])).toBe('42501:agreement'); expect(await w.rows('select id from public.captures')).toHaveLength(1); expect(await w.rows('select id from public.class_notes')).toHaveLength(0);
  });
  it('the coach\u2019s words without the picture need no agreement; a picture nobody can be seen in neither', async () => { await w.as(coach); expect(await keep(1, 'text', { students: [kabir] }, [line(11, kabir)])).toMatchObject({ state: 'waiting' }); expect(await keep(2, 'photo', {}, [{ id: id(12), section: 'class', body: 'The beam is up', source: 'moment' }])).toMatchObject({ state: 'waiting' }); });
  it('a child who was not in that class cannot be seen in it', async () => { await w.as(owner); await attest(zoya, true, true, true); await attest(dev, true, true, true); for (const x of [zoya, dev]) expect(await keep(1, 'photo', { students: [x] })).toBe('22023:child'); expect(await keep(1, 'photo', { students: Array.from({ length: 31 }, (_, i) => id(i)) })).toBe('22023:limit'); });
});

describe('ai_child_names', () => {
  it('every child of the academy with every way their name is written, also one who was archived, in one value and for the server only', async () => {
    await w.root(); await w.db.exec(`insert into coach_private.child_spellings(student_id, script, written, name_hash) values ('${kabir}', 'deva', 'कबीर', 'x'); set session_replication_role = replica; update public.students set archived_at = now() where id = '${mira}'; set session_replication_role = origin`); await w.server();
    const r = await w.fn<{ id: string; names: string[] }[]>('ai_child_names', { p_academy: academy }); expect(r).toHaveLength(6); expect(r.find(x => x.id === kabir)!.names).toEqual(['Kabir Sen', 'कबीर']); expect(r.find(x => x.id === mira)!.names).toEqual(['Mira Shah']); expect(await w.fn('ai_child_names', { p_academy: id(999) })).toEqual([]);
    for (const u of [owner, coach, null]) { await w.as(u); expect(await w.fn('ai_child_names', { p_academy: academy })).toBe('42501:'); }
  });
});

describe('reserve_ai_use', () => {
  const use = (p_kind: unknown, p_user = coach) => w.fn('reserve_ai_use', { p_academy: academy, p_user, p_kind });
  it.each(Object.entries(AI_USES_A_DAY))('%s: %i in 24 hours for one person, then P0409', async (kind, most) => {
    await w.server(); for (let i = 0; i < most; i++) expect(await use(kind)).toBe(''); expect(await use(kind)).toBe('P0409:limit'); expect(await use(kind, owner)).toBe(''); expect(await w.rows('select 1 from public.ai_uses')).toHaveLength(most + 1);
    await w.root(); await w.db.exec(`update public.ai_uses set at = at - interval '25 hours'`); await w.server(); expect(await use(kind)).toBe('');
  });
  it('counts each kind by itself, and keeps who and when, nothing else', async () => { await w.server(); for (let i = 0; i < 10; i++) await use('moment'); expect(await use('moment')).toBe('P0409:limit'); expect(await use('words')).toBe(''); expect((await w.rows(`select column_name c from information_schema.columns where table_name='ai_uses' order by 1`)).map(x => x.c)).toEqual(['academy_id', 'at', 'id', 'kind', 'user_id']); });
  it('only for a person of that academy: owner, or staff whose access stands', async () => { await w.server(); for (const u of [owner, admin, coach, other]) expect(await use('words', u)).toBe(''); for (const u of [gone, rival, parent, id(99)]) expect(await use('words', u)).toBe('42501:access'); expect(await w.rows('select 1 from public.ai_uses')).toHaveLength(4); });
  it('only the server, and only a known kind', async () => { for (const u of [coach, owner, null]) { await w.as(u); expect(await use('words')).toBe('42501:'); } await w.server(); expect(await use('chat')).toBe('22023:form'); expect(await use(null)).toBe('22023:form'); });
});
