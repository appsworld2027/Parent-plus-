// V6.6-CHG-34, 35, 41: what Check and choose really sends, given to the real save_capture, my_captures, change_capture and delete_capture on a DISPOSABLE in-memory database. Fictional data only.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { CaptureOut } from '../src/contracts/classReview';
import { shipped } from '../src/library';
import { saveRequest, startValues } from '../src/v6/record/check/model';
import { saveCheck } from '../src/v6/record/check/save';
import type { Around, CheckValues, Point, Taken } from '../src/v6/record/check/types';
import { newId } from '../src/v6/students/newId';
import { academy, admin, art, coach, dev, id, kabir, mira, other, owner, s2, tara, v66World, type World } from './v66-database';

let w: World;
beforeAll(async () => { w = await v66World(); }, 120_000); beforeEach(async () => { await w.db.exec('begin'); await w.as(coach); }); afterEach(async () => { await w.db.exec('rollback; reset role'); }); afterAll(async () => { await w?.db.close(); });
const KIDS = [{ id: mira, name: 'Mira Shah', shown: 'Mira Shah' }, { id: kabir, name: 'Kabir Sen', shown: 'Kabir Sen' }], ACT = { key: 'lib:drawing:dr-one:0', name: 'Shapes to characters' }, blob = new Blob(['x']);
const around = (more: Partial<Around> = {}): Around => ({ class: { sessionId: s2, batchId: art, name: 'Little Artists', startsAt: new Date().toISOString(), reviewed: false }, kids: KIDS, activities: [ACT], skills: ['Colour use', 'Confidence'], pack: 'drawing', fromReview: false, ...more });
const taken = (mode: Taken['mode'], more: Partial<Taken> = {}): Taken => ({ id: id(900), mode, blob, uri: null, sound: ['photo', 'text'].includes(mode) ? null : blob, seconds: ['photo', 'text'].includes(mode) ? null : 12.6, fromFile: false, ...more });
const request = (v: Partial<CheckValues>, t: Taken, a = around()) => { const r = saveRequest({ ...startValues(t, a, {}), purpose: 'class', ...v }, t, a, { academy, t: shipped, everyone: KIDS, newId }); return { p_capture: r.capture, p_lines: r.lines, p_skills: r.skills, p_reflections: r.reflections }; };
const point = (more: Partial<Point>): Point => ({ id: 'x', body: 'The cone gave a place to stop', source: 'ai_saw', at: 6, quote: '', student: null, skills: [], on: true, edited: false, safety: null, ...more });
const NOTES = { points: [point({ student: mira, skills: [{ skill: 'Confidence', value: 'up' }] }), point({ source: 'ai_heard', at: null, quote: 'One step, then stop', body: 'You gave short cues' }), point({ source: 'ai_idea', at: null, quote: 'The cone gave a place to stop', body: 'Use the cone again' })], progress: true, aiWords: '0:02 It is set up.', words: '0:02 It is set up.' } satisfies Partial<CheckValues>;
const yes = async (student: string, photos = true, videos = true) => { await w.as(owner); await w.fn('record_coach_media_consent', { target_academy: academy, target_student: student, guardian_name: 'Fictional Parent', evidence_note: 'On paper', allow_photos: photos, allow_videos: videos, allow_parent_sharing: false }); await w.as(coach); };

describe('every kind of Save is taken as it is sent', () => {
  it('words about the class, a child, two children; skills by tap; My teaching; Others', async () => {
    const all: [string, Partial<CheckValues>, Taken, string][] = [
      ['class', { words: 'the shapes worked', activity: ACT }, taken('text'), 'waiting'], ['child', { purpose: 'student', who: [kabir], words: 'mixed green alone and was more confident', activity: ACT }, taken('text'), 'waiting'], ['two', { purpose: 'student', who: [mira, kabir], words: 'Kabir Sen helped Mira Shah' }, taken('text'), 'waiting'],
      ['taps', { purpose: 'student', who: [kabir], skills: [{ skill: 'Confidence', value: 'up' }, { skill: 'Colour use', value: 'work' }] }, taken('text'), 'waiting'], ['me', { purpose: 'me', words: 'I explained for too long' }, taken('audio'), 'waiting'], ['others', { purpose: 'keep', agreed: true }, taken('audio'), 'alone'], ['pdf', { purpose: 'keep', words: 'A plan' }, taken('file', { fromFile: true }), 'alone'], ['no child', { none: true, words: 'The easel' }, taken('photo'), 'waiting'], ['long', { words: 'One more sentence about the class. '.repeat(80).trim() }, taken('text'), 'waiting'],
    ];
    for (const [i, [name, v, t, state]] of all.entries()) expect(await w.fn('save_capture', request(v, { ...t, id: id(901 + i) })), name).toMatchObject({ id: id(901 + i), state });
    const list = (await w.db.query<CaptureOut>('select * from public.my_captures($1, null, 50)', [academy])).rows; expect(list).toHaveLength(all.length);
  });
  it('a video with notes: lines, the child’s skill, the idea for the next class and the mark of AI; the second is whole', async () => {
    await yes(mira); expect(await w.fn('save_capture', request({ ...NOTES, who: [mira], activity: ACT, said: 'a secret sentence' }, taken('video')))).toMatchObject({ state: 'waiting' });
    expect(await w.rows('select section, source, at_seconds from public.class_notes order by section')).toEqual([{ section: 'class', source: 'ai_heard', at_seconds: null }, { section: 'next', source: 'ai_idea', at_seconds: null }, { section: 'student', source: 'ai_saw', at_seconds: 6 }]);
    expect(await w.rows('select mode, seconds, with_ai, has_sound from public.captures')).toEqual([{ mode: 'video', seconds: 12, with_ai: true, has_sound: true }]); expect(await w.rows('select skill, value from public.class_note_skills')).toEqual([{ skill: 'Confidence', value: 'up' }]);
    expect(JSON.stringify([await w.rows('select * from public.captures'), await w.rows('select * from public.class_notes')])).not.toContain('secret');
  });
});
it('the database itself refuses a photo or video with a child whose parent has not agreed, and takes the words alone', async () => {
  await yes(mira, true, false); expect(await w.fn('save_capture', request({ who: [kabir], words: 'x' }, taken('photo')))).toBe('42501:agreement'); expect(await w.fn('save_capture', request({ who: [mira], words: 'x' }, taken('video')))).toBe('42501:agreement'); expect(await w.fn('save_capture', request({ who: [mira], words: 'x' }, taken('photo')))).toMatchObject({ state: 'waiting' });
  expect(await w.fn('save_capture', request({ purpose: 'student', who: [kabir], words: 'x' }, taken('text', { id: id(950) })))).toMatchObject({ state: 'waiting' });
});
it('a child who joined after that day is refused with the reason the screen knows; one whose last day was put back may be named in words, never in a photo (QA-DEF-15108, SQL 1070)', async () => {
  const about = (who: string, name: string, t: Taken) => w.fn('save_capture', request({ purpose: 'student', who: [who], words: 'x' }, t, around({ kids: [{ id: who, name, shown: name }] })));
  expect(await about(dev, 'Dev Nair', taken('text'))).toBe('22023:child'); expect(await about(tara, 'Tara Bose', taken('photo'))).toBe('22023:child'); expect(await about(tara, 'Tara Bose', taken('text'))).toMatchObject({ state: 'waiting' });
});
it('the same request twice is one recording; another one under its id is refused', async () => { const r = request({ words: 'once' }, taken('text')); const a = await w.fn('save_capture', r); expect(await w.fn('save_capture', r)).toEqual(a); expect(await w.rows('select id from public.captures')).toHaveLength(1); expect(await w.fn('save_capture', request({ words: 'other' }, taken('text')))).toBe('P0409:different'); });
it('one put-aside sound saved in two tabs: one recording, and the sound that was kept stays on this phone', async () => {
  const phone = new Map<string, Blob>(), save = (words: string) => { const r = request({ words, agreed: true }, taken('audio')); return saveCheck({ capture: { ...r.p_capture, has_sound: true }, lines: r.p_lines, skills: r.p_skills, reflections: r.p_reflections, shown: {} as never }, blob, { keepSound: async (i, b) => { phone.set(i, b); }, removeSound: async i => { phone.delete(i); }, save: async d => { const a = await w.fn('save_capture', { p_capture: d.capture, p_lines: d.lines, p_skills: d.skills, p_reflections: d.reflections }); if (typeof a === 'string') throw { hint: a.split(':')[1] }; return { how: 'saved', state: (a as { state: 'waiting' }).state }; } }); };
  expect(await save('the shapes worked')).toMatchObject({ how: 'saved' }); const again = await save('the shapes worked'); expect(await w.rows('select id from public.captures')).toHaveLength(1); expect(again).toHaveProperty('problem'); expect([...phone.keys()]).toEqual([id(900)]);
});
it('Recordings: remove the sound, delete, and nobody else reads them', async () => {
  await w.fn('save_capture', request({ purpose: 'keep', agreed: true, words: 'mine' }, taken('audio'))); expect(await w.fn('change_capture', { p_capture: id(900), p_title: null, p_words: null, p_has_sound: false, p_expected_revision: null })).toMatchObject({ id: id(900) });
  for (const who of [owner, admin, other]) { await w.as(who); expect((await w.db.query('select * from public.my_captures($1, null, 50)', [academy])).rows, who).toEqual([]); }
  await w.as(coach); const [mine] = (await w.db.query<CaptureOut>('select * from public.my_captures($1, null, 50)', [academy])).rows; expect(mine).toMatchObject({ has_sound: false, words: 'mine' }); await w.fn('delete_capture', { p_capture: id(900) }); expect(await w.rows('select id from public.captures')).toEqual([]);
});
