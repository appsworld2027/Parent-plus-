// QA-DEF-15048 (V6-R-77, 10-V6.6-CHANGES 6.7): Voice under Feedback, To parents. The sound goes to review-words in the request and is kept nowhere; the words are split by child on the phone, by the rules the server used. Fictional names only.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import '../src/library/late';
import { draftRows } from '../supabase/functions/voice-draft/draftRows';
import { splitByChild } from '../supabase/functions/voice-draft/splitByChild';
import { heardWords, spokenDraft } from '../src/v6/students/spoken';
import { FORMS_KEY, createForms } from '../src/v6/students/formStore';
import { REVIEW_SAFETY_WORDS } from './support/reviewSafetyWords';
import { emptyForm } from '../src/v6/students/model';
import { approveVoiceDraft, isSafetyFlag, type ReviewClient } from '../src/voice/service';

const KIDS = [{ id: 'k0', name: 'Aarav' }, { id: 'k1', name: 'Mira S' }, { id: 'k2', name: 'Mira K' }], TEXT = 'Mira did really well today. Aarav needs to keep going with focus. The whole class sang. Aarav fell and hurt his knee.';
let n = 0; const id = () => `i${++n}`, made = (text = TEXT) => spokenDraft({ academy: 'a1', batch: 'b1', kids: KIDS, text }, id);
const sound = new Blob(['sound'], { type: 'audio/webm' }), answers = (over: object = {}) => ({ online: () => true, words: vi.fn(async () => ({ text: TEXT, parts: [] })), ...over });

describe('the words', () => {
  it('are split as the server split them: one note for each child, one for the class, harm apart and only for the coach, the unclear name asked', () => {
    const s = splitByChild(TEXT, KIDS), { rows } = draftRows(s), d = made();
    expect(d.items.map(i => [i.studentId, i.text, i.flag, i.scope])).toEqual(rows.map(r => [r.studentId, r.text, r.flag ?? null, r.scope ?? 'student']));
    expect(d.items.map(i => [i.studentId, i.scope, i.flag, i.nameUnclear])).toEqual([['k0', 'student', null, false], ['k0', 'student', 'injury', false], [null, 'batch', null, false], [null, 'student', null, true]]);
    expect(d).toMatchObject({ here: true, academyId: 'a1', batchId: 'b1' }); expect(new Set(d.items.map(i => i.id)).size).toBe(4);
  });
  it('about harm stay with the coach by the words of the class review too, not only by the older ones (QA-DEF-15054)', () => {
    const kids = [{ id: 'r', name: 'Rehan' }, { id: 'm', name: 'Meera' }], say = (text: string) => spokenDraft({ academy: 'a1', batch: 'b1', kids, text }, id).items;
    for (const harm of ['A man touched Rehan.', 'Rehan ko papa marte hain.', 'Rehan ghar jaane se darta hai.', 'रेहान रो रहा था।', 'Rehan pushed Meera.']) {
      const all = say(`Rehan balanced on one foot for ten seconds. ${harm}`); expect(all.find(i => i.studentId === 'r' && !i.flag)?.text, harm).toBe('Rehan balanced on one foot for ten seconds.');
      expect(all.filter(i => i.text.includes(harm)).map(i => isSafetyFlag(i.flag)), harm).toEqual([true]);
    }
    expect(say('Everybody sang. Papa ne sabko maara, everybody saw it.').filter(i => i.scope === 'batch').map(i => i.text)).toEqual(['Everybody sang.']);
    // The class review's rule, whole and alone: each of its sentences, and sport is no harm (P358, P314).
    const all = [{ id: 'r', name: 'Rehan' }, { id: 'a', name: 'Aarav' }]; for (const [s, kind] of REVIEW_SAFETY_WORDS) expect(spokenDraft({ academy: 'a1', batch: 'b1', kids: all, text: s }, id).items.map(i => isSafetyFlag(i.flag)).includes(true), s).toBe(!!kind);
    for (const sport of ['Rehan kicked the ball well.', 'Rehan learned the front kick.', 'Rehan ne goal maara.', 'Rehan hit the target twice.']) expect(say(sport).map(i => [i.studentId, i.flag]), sport).toEqual([['r', null]]);
    expect(say('Rehan was lazy today.').map(i => i.flag)).toEqual(['label-word']); // the wording is still asked about
    expect(say('Rehan fell and hurt his knee.').map(i => i.flag)).toEqual(['injury']); expect(say('Rehan drew a cat with bright colours.').map(i => i.flag)).toEqual([null]);
  });
  it('come from the words service alone; nothing said is not a failure of the service', async () => {
    const ok = answers(); expect(await heardWords('a1', sound, ok)).toBe(TEXT); expect(ok.words).toHaveBeenCalledWith('a1', sound);
    const none = answers({ words: vi.fn(async () => { throw Object.assign(new Error('x'), { code: 'NO_WORDS' }); }) }); expect(await heardWords('a1', sound, none)).toBe('');
    await expect(heardWords('a1', sound, answers({ words: vi.fn(async () => { throw Object.assign(new Error('x'), { code: 'OFF' }); }) }))).rejects.toThrow();
    const away = answers({ online: () => false }); await expect(heardWords('a1', sound, away)).rejects.toThrow(); expect(away.words).not.toHaveBeenCalled();
  });
});
it('approved, each child gets their own note, harm goes to nobody, and no voice note or draft is touched on the server', async () => {
  const calls: [string, any][] = [], rc: ReviewClient = { pending: async () => [], rpc: async (name, args) => { calls.push([name, args]); return { error: null, data: name === 'save_observation' ? { id: args.target_observation, revision: 1, status: 'recorded' } : name === 'queue_parent_feedback' ? (args.selected_students as string[]).map(x => ({ x })) : null }; } };
  const d = made('Aarav drew circles. Aarav fell and hurt his knee. The whole class sang.');
  await approveVoiceDraft({ academy: 'a1', batch: 'b1', draftId: null, items: d.items.map(i => ({ ...i, decision: i.flag ? 'skip' as const : 'approve' as const })), batchStudents: KIDS, everyone: KIDS, ordinary: {} }, rc);
  expect(calls.filter(c => c[0] === 'save_observation').map(c => [c[1].target_observation, c[1].recipient_ids, c[1].note_text])).toEqual([[d.items[0].id, ['k0'], 'Aarav drew circles.'], [d.items[2].id, ['k0', 'k1', 'k2'], 'The whole class sang.']]);
  expect(calls.map(c => c[0]).filter(x => /voice/.test(x))).toEqual([]);
});
describe('what was heard is the coach\'s own writing now: it stays on this phone until it is sent', () => {
  const phone = () => { const kept = new Map<string, string>(); return { kept, getItem: async (k: string) => kept.get(k) ?? null, setItem: async (k: string, v: string) => { kept.set(k, v); }, removeItem: async (k: string) => { kept.delete(k); } }; };
  const voice = () => ({ draft: made(), transcript: TEXT, settled: { i4: 'k1' } }), form = { ...emptyForm(''), mode: 'voice' as const };
  it('after a reload it is there, with the settled name; a sign-out asks about it and removes it', async () => {
    const p = phone(), v = voice(), a = createForms(p as never); a.keep('u', 'a1', 'b1', { form, openedFor: '', voice: v }); await a.settled(); expect(await a.any()).toBe(true);
    const b = createForms(p as never); await b.restore('u', 'a1'); expect(b.written('u', 'a1', 'b1').voice).toEqual(v); await b.wipe(); expect(p.kept.size).toBe(0);
  });
  it('a note of the server is still never kept here, and a damaged one is dropped without the rest', async () => {
    const p = phone(), a = createForms(p as never), { here: _, ...old } = made(); a.keep('u', 'a1', 'b1', { form: { ...form, text: 'typed' }, openedFor: '', voice: { ...voice(), draft: old } }); await a.settled(); expect(p.kept.get(FORMS_KEY)).not.toContain('Aarav');
    a.keep('u', 'a1', 'b1', { form: { ...form, text: 'typed' }, openedFor: '', voice: voice() }); await a.settled(); p.kept.set(FORMS_KEY, p.kept.get(FORMS_KEY)!.replace('"items":[', '"items":[7,')); const b = createForms(p as never); await b.restore('u', 'a1'); expect(b.written('u', 'a1', 'b1')).toMatchObject({ form: { text: 'typed' } }); expect(b.written('u', 'a1', 'b1').voice).toBeUndefined();
  });
  it('words that come when the coach has left the screen are kept for them, but never after a sign-out or for somebody else', async () => {
    const p = phone(), a = createForms(p as never), v = voice(); a.keep('u', 'a1', 'b1', { form: { ...form, text: 'typed' }, openedFor: '' }); a.late('u', 'a1', 'b1', v); await a.settled(); expect(a.written('u', 'a1', 'b1')).toMatchObject({ voice: v, form: { mode: 'voice', text: 'typed' } });
    await a.wipe(); a.late('u', 'a1', 'b1', v); await a.settled(); expect(p.kept.size).toBe(0); a.keep('other', 'a1', 'b1', { form, openedFor: '' }); a.late('u', 'a1', 'b1', v); expect(a.written('other', 'a1', 'b1').voice).toBeUndefined();
  });
});
describe('words that wait on this phone count as waiting, as a draft of the server did', () => {
  const phone = () => { const kept = new Map<string, string>(); return { kept, getItem: async (k: string) => kept.get(k) ?? null, setItem: async (k: string, v: string) => { kept.set(k, v); }, removeItem: async (k: string) => { kept.delete(k); } }; };
  const form = { ...emptyForm(''), mode: 'voice' as const };
  it('after a reload they are listed with the settled name, for this coach in this academy only', async () => {
    const p = phone(), a = createForms(p as never), d = made(), unclear = d.items.find(i => i.nameUnclear)!; a.keep('u', 'a1', 'b1', { form, openedFor: '', voice: { draft: d, transcript: TEXT, settled: { [unclear.id]: 'k1' } } }); await a.settled();
    const got = await createForms(p as never).waiting('u', 'a1'); expect(got.map(x => x.draftId)).toEqual([d.draftId]); expect(got[0].items.find(i => i.id === unclear.id)).toMatchObject({ studentId: 'k1', nameUnclear: false });
    expect(await createForms(phone() as never).waiting('u', 'a1')).toEqual([]); expect(await createForms(p as never).waiting('u', 'a2')).toEqual([]);
  });
  it('a second academy never costs the words of the first: each has its own place, on the phone and in memory (P358)', async () => {
    const p = phone(), a = createForms(p as never), d = made(), other = made('Mira K sang.'), voice = { draft: d, transcript: TEXT, settled: {} };
    a.keep('u', 'a1', 'b1', { form: { ...form, text: 'typed' }, openedFor: '', voice }); await a.settled(); expect(await a.waiting('u', 'a2')).toEqual([]); a.keep('u', 'a2', 'b9', { form, openedFor: '', voice: { draft: other, transcript: 'x', settled: {} } }); await a.settled();
    for (const s of [a, createForms(p as never)]) { await s.restore('u', 'a2'); expect((await s.waiting('u', 'a1')).map(x => x.draftId)).toEqual([d.draftId]); expect((await s.waiting('u', 'a2')).map(x => x.draftId)).toEqual([other.draftId]); expect(s.written('u', 'a1', 'b1').form.text).toBe('typed'); }
    // Written in the second academy before anything of the first was read: the first stays too.
    const early = createForms(p as never); early.keep('u', 'a2', 'b8', { form: { ...form, text: 'new' }, openedFor: '' }); await early.settled(); expect(await createForms(p as never).waiting('u', 'a1')).toHaveLength(1);
    // A late answer for a coach who has gone changes nothing for the one who is here.
    a.keep('v', 'a1', 'b1', { form: { ...form, text: 'of v' }, openedFor: '' }); await a.settled(); expect(await a.waiting('u', 'a1')).toEqual([]); expect(a.written('v', 'a1', 'b1').form.text).toBe('of v'); expect([...p.kept.values()].join()).not.toContain('Aarav'); await a.wipe(); expect(p.kept.size).toBe(0);
  });
  it('a second recording in the same class never takes the place of the first: both wait, each with its own names, until each is sent (P358)', async () => {
    const p = phone(), a = createForms(p as never), one = made('Aarav sang the whole song. Aarav fell and hurt his knee. Mira danced.'), two = made('Mira K drew a lovely house.'), three = made('Aarav clapped.'), voice = (draft: ReturnType<typeof made>, settled = {}) => ({ draft, transcript: 'x', settled }), unclear = one.items.find(i => i.nameUnclear)!.id;
    a.keep('u', 'a1', 'b1', { form, openedFor: '', voice: voice(one, { [unclear]: 'k1' }) }); a.keep('u', 'a1', 'b1', { form, openedFor: '', voice: voice(two) }); a.keep('u', 'a1', 'b1', { form: { ...form, text: 'typed' }, openedFor: '', voice: voice(two) }); a.late('u', 'a1', 'b1', voice(three)); await a.settled();
    for (const s of [a, createForms(p as never)]) { const all = await s.waiting('u', 'a1'); expect(all.map(d => d.draftId).sort()).toEqual([one, two, three].map(d => d.draftId).sort()); expect(all.find(d => d.draftId === one.draftId)!.items.map(i => [i.studentId, i.flag])).toEqual([['k0', null], ['k0', 'injury'], ['k1', null]]); expect(s.written('u', 'a1', 'b1')).toMatchObject({ voice: { draft: { draftId: three.draftId } }, form: { text: 'typed' } }); }
    a.sent('u', 'a1', one.draftId); a.sent('u', 'a1', three.draftId); expect((await a.waiting('u', 'a1')).map(d => d.items.map(i => i.text)).sort()).toEqual([['Aarav fell and hurt his knee.'], ['Mira K drew a lovely house.']]);
  });
  it('heard words are not lost by a typed message that is sent, nor by turning to another child and back', async () => {
    const a = createForms(phone() as never), one = made('Aarav sang.'), two = made('Mira K sang.'), voice = (draft: ReturnType<typeof made>) => ({ draft, transcript: 'x', settled: {} }), left = async () => (await a.waiting('u', 'a1')).map(d => d.draftId).sort();
    a.keep('u', 'a1', 'b1', { form: { ...form, text: 'typed', mode: 'type' }, openedFor: '', voice: voice(one) }); a.forget('u', 'a1', 'b1'); expect(await left()).toEqual([one.draftId]); expect(a.written('u', 'a1', 'b1').form.text).toBe(''); expect(a.written('u', 'a1', 'b1').voice).toBeUndefined();
    const from = { review: 'r', child: 'k0', text: 'of the review' }; for (const v of [one, two]) { a.keep('u', 'a1', 'b1', { form: { ...form, who: 'k0', text: 'of the review' }, openedFor: 'k0', from: from as never, voice: voice(v) }); a.turnTo('u', 'a1', 'b1', 'k1'); }
    expect(await left()).toEqual([one.draftId, two.draftId].sort()); a.written('u', 'a1', 'b1', 'k2'); a.written('u', 'a1', 'b1', 'k0'); expect(await left()).toEqual([one.draftId, two.draftId].sort());
  });
  it('a line about harm does not go with the notes that were sent: it stays, marked, until the coach removes it or 24 hours have passed (P314)', async () => {
    let now = Date.parse('2026-12-28T10:00:00Z'); const p = phone(), clock = () => now, a = createForms(p as never, clock), d = spokenDraft({ academy: 'a1', batch: 'b1', kids: KIDS, text: TEXT }, id, new Date(now)), voice = { draft: d, transcript: TEXT, settled: {} };
    a.keep('u', 'a1', 'b1', { form, openedFor: '', voice }); a.sent('u', 'a1', d.draftId); await a.settled();
    for (const s of [a, createForms(p as never, clock)]) { const [left, ...more] = await s.waiting('u', 'a1'); expect(more).toEqual([]); expect(left.items.map(i => [i.text, i.flag])).toEqual([['Aarav fell and hurt his knee.', 'injury']]); expect(left.batchId).toBe('b1'); expect(s.written('u', 'a1', 'b1', '', true).voice).toBeUndefined(); expect(await s.any()).toBe(true); }
    expect(p.kept.get(FORMS_KEY)).not.toContain('really well');
    const b = createForms(p as never, clock), [left] = await b.waiting('u', 'a1'); b.gone('u', 'a1', left.draftId); await b.settled(); expect(await b.waiting('u', 'a1')).toEqual([]); expect(p.kept.size).toBe(0);
    now += 24 * 3600_000 - 1; expect(await a.waiting('u', 'a1')).toHaveLength(1); now += 1; expect(await a.waiting('u', 'a1')).toEqual([]); await a.settled(); expect(p.kept.size).toBe(0);
  });
  it('after 24 hours a line about harm goes from words that were never sent too, and the rest stays', async () => {
    let now = Date.parse('2026-12-28T10:00:00Z'); const p = phone(), a = createForms(p as never, () => now), d = spokenDraft({ academy: 'a1', batch: 'b1', kids: KIDS, text: TEXT }, id, new Date(now)); a.keep('u', 'a1', 'b1', { form, openedFor: '', voice: { draft: d, transcript: TEXT, settled: {} } }); await a.settled();
    now += 24 * 3600_000; const b = createForms(p as never, () => now); expect((await b.waiting('u', 'a1'))[0].items.map(i => i.flag)).toEqual([null, null, null]); await b.settled(); expect(JSON.stringify(b.written('u', 'a1', 'b1'))).not.toContain('knee'); expect(p.kept.get(FORMS_KEY)).not.toContain('knee'); expect(p.kept.get(FORMS_KEY)).toContain('really well');
  });
  it('sent, they wait no longer, also where they waited beside the words for one child; what the coach typed stays', async () => {
    const p = phone(), a = createForms(p as never), d = made(), voice = { draft: d, transcript: TEXT, settled: {} };
    a.keep('u', 'a1', 'b1', { form, openedFor: '', voice }); a.written('u', 'a1', 'b1', 'k0'); expect(await a.waiting('u', 'a1')).toHaveLength(1); a.gone('u', 'a1', d.draftId); expect(await a.waiting('u', 'a1')).toEqual([]);
    a.keep('u', 'a1', 'b1', { form: { ...form, text: 'typed' }, openedFor: '', voice }); a.gone('u', 'a1', 'another'); expect(await a.waiting('u', 'a1')).toHaveLength(1); a.gone('u', 'a1', d.draftId); await a.settled(); expect(await a.waiting('u', 'a1')).toEqual([]); expect(a.written('u', 'a1', 'b1').form.text).toBe('typed'); expect(p.kept.get(FORMS_KEY)).not.toContain('Aarav');
  });
});
describe('no screen of V6 puts sound or video into the store (V6-R-77)', () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [join(dir, f.name)] : [])), all = files('src/v6').map(f => [f, readFileSync(f, 'utf8')] as const);
  it('none uses the old way of voice notes', () => { expect(all.length).toBeGreaterThan(100); expect(all.filter(([, s]) => /createAndUploadVoiceNote|createTypedVoiceNote|requestVoiceDraft|requestTypedDraft|create_voice_note|['"`]voice-notes?['"`/]|['"`]voice-draft['"`]/.test(s)).map(([f]) => f)).toEqual([]); });
  it('what V6 itself puts there is a picture, and nothing else', () => { const puts = all.flatMap(([f, s]) => [...s.matchAll(/\.upload\([^;]*/g)].map(m => [f, m[0]] as const)); expect(puts.length).toBeGreaterThan(0); for (const [f, put] of puts) expect(put, f).toMatch(/contentType: 'image\/(jpeg|png)'/); });
  it('every file that opens a microphone or a camera is walked by testing/v6/hidden-page.spec.ts: a new one belongs there first (QA-DEF-15055)', () => {
    expect(all.filter(([, s]) => /createWebEngine\(|\bgetUserMedia\(|SpeechRecognition\(/.test(s)).map(([f]) => f).sort()).toEqual(['src/v6/record/capture/useCapture.ts', 'src/v6/review/work.ts', 'src/v6/students/VoicePanel.tsx', 'src/v6/week/Camera.tsx', 'src/v6/week/ScheduleScreen.tsx']);
    const walk = readFileSync('testing/v6/hidden-page.spec.ts', 'utf8'); for (const place of ['Record, sound', 'Record, video', 'Record, the camera for a photo', 'the class review', 'Feedback, To parents, Voice', 'Class setup, Tap to speak', 'Class setup, the camera']) expect(walk).toContain(`['${place}'`);
  });
  it('and it borrows no other part that puts something there but the coach\'s own photo', () => { const borrowed = all.flatMap(([f, s]) => [...s.matchAll(/from '((?:\.\.\/)+(?:class-media|photos|coachpage|provider)\/[^']+)'/g)].map(m => `${f} ${m[1].replace(/^(\.\.\/)+/, '')}`)); expect(borrowed.filter(x => !/coachpage\//.test(x))).toEqual([]); });
});

describe('badly heard words before Approve (P392)', () => {
  const kids = [{ id: 'k', name: 'Karan Joshi' }, { id: 'r', name: 'Rehan Shah' }], text = 'Karan was shy today. Rehan was brave today.';
  it('a child whose name only one listener heard is asked, and the words are told', () => { const d = spokenDraft({ academy: 'a1', batch: 'b1', kids, text, parts: [{ at: 0, text, unsure: ['Karan'], other: 'Kiran was not shy today.' }] }, id); expect(d.unsure).toEqual(['Karan']); expect(d.other).toEqual(['Kiran was not shy today.']); expect(d.items.map(i => [i.studentId, i.nameUnclear])).toEqual([[null, true], ['r', false]]); });
  it('nothing in doubt: as before', () => { const d = spokenDraft({ academy: 'a1', batch: 'b1', kids, text, parts: [{ at: 0, text }] }, id); expect(d.unsure).toBeUndefined(); expect(d.items.map(i => i.studentId)).toEqual(['k', 'r']); });
  it('the marks come along with the words', async () => { const parts = [{ at: 0, text: 'Karan.', unsure: ['Karan'] }], got: unknown[] = []; await heardWords('a1', new Blob(['x']), { online: () => true, words: async () => ({ text: 'Karan.', parts }) }, p => got.push(...p)); expect(got).toEqual(parts); });
});
