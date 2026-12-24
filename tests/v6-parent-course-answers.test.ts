// V6-SCR-53, V6-R-31: a parent's question is answered from the coach's own facts, then from the course of that very subject, and otherwise by the coach. Fictional data only.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, courseHeld, loadPack, loadPackResult, type ExpertisePack } from '../src/curriculum';
import { createLibrary } from '../src/library';
import { matchQuestion } from '../src/v6/parent/courseAnswers';
import { answerFor, assemble, draftPage, readExtra } from '../src/v6/parent/page';

const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }), ASK = lib.text('profprev.coach-will-answer');
const page = (over = {}, answers: Record<string, string> | null = null) => assemble({ ...draftPage({ activity: 'x', about: 'x', age_group: '5 to 12', area: 'Indiranagar', price_note: '' }, {}, 'Ananya'), ...over }, readExtra({ name: 'Ananya', subject: 'drawing', classes: [{ name: 'Beginners', day: 1, time: '16:00' }] }), { ref: null, address: '', answers });
const say = (q: string, course: ExpertisePack | null, p = page()) => answerFor(q, p, lib, course);

describe('every course', () => {
  it.each(ALL_PACK_CODES)('%s: each of its questions gets its own answer, named as the course’s, except what the coach answers', async code => {
    const { pack } = await loadPackResult(code); expect(pack.code).toBe(courseHeld(code) ? 'general' : code);
    for (const q of pack.parentQuestions!) { const a = say(q.title, pack); if (code === 'chess' && q.id === 'ch-ask-1') { expect(a.text).toContain('5 to 12'); continue; } expect(a, q.title).toMatchObject({ known: true, course: true }); expect(a.text.endsWith(q.text), q.title).toBe(true); expect(a.text).not.toBe(q.text); }
  });
  it('another subject’s answer never appears', async () => {
    const all = await Promise.all(ALL_PACK_CODES.filter(c => !courseHeld(c)).map(c => loadPack(c)));
    for (const mine of all) { const own = new Set(mine.parentQuestions!.map(q => q.text)); for (const other of all) if (other !== mine) for (const q of other.parentQuestions!) { const a = say(q.title, mine); if (a.course) expect([...own].some(t => a.text.endsWith(t)), `${mine.code}: ${q.title}`).toBe(true); } }
  });
});
describe('the coach’s own facts come first', () => {
  it('timings, area, fee and age are never the course’s', async () => {
    const chess = await loadPack('chess'), p = page({ price_note: '₹2,000 a month' });
    for (const [q, own] of [['What are the timings?', '4 PM'], ['Where are the classes?', 'Indiranagar'], ['What are the fees?', '₹2,000'], ['What age is right to start?', '5 to 12']]) { const a = say(q, chess, p); expect(a.text).toContain(own); expect(a.course).toBeUndefined(); }
  });
  it('what the coach wrote about what to bring wins over the course', async () => { const d = await loadPack('drawing'); expect(say('What should we buy?', d, page({}, { bring: 'Only a water bottle.' })).text).toBe('Only a water bottle.'); expect(say('What should we buy?', d)).toMatchObject({ course: true }); });
  it('a word of the coach’s facts inside another question does not hide the course’s answer', async () => {
    expect(say('Are scissors safe at this age?', await loadPack('craft')).text).toContain('round-tip'); expect(say('When do matches start?', await loadPack('badminton')).text).toContain('half-court'); expect(say('How long should practice be?', await loadPack('music')).text).toContain('Ten minutes');
  });
});
describe('nothing is guessed', () => {
  it('a trial, bare safety, money, health and anything the course does not ask stay with the coach', async () => {
    for (const code of ['drawing', 'football', 'yoga', 'cricket'] as const) for (const q of ['Can we try a class?', 'Is there a free trial?', 'Is it safe?', 'What are the fees?', 'Do you teach at home?', 'home?', 'My child has asthma, is it safe?', 'My child has a heart problem', 'Is there parking?', 'Can I watch?', 'How many children are in a class?', 'Are you certified?', '???']) expect(say(q, await loadPack(code)), `${code}: ${q}`).toEqual({ text: ASK, known: false });
  });
  it('other words for the same question are understood, half a likeness is not', async () => {
    const f = (await loadPack('football')).parentQuestions!, id = (q: string) => matchQuestion(q, f)?.id;
    expect(id('is heading taught')).toBe('fb-q-1'); expect(id('Do you teach heading?')).toBe('fb-q-1'); expect(id('which shoes?')).toBe('fb-q-2'); expect(id('Do they need shin pads?')).toBe('fb-q-3');
    for (const q of ['Is heading allowed at the match?', 'Do you sell shoes and socks?', 'hot lunch?', '', 'child']) expect(id(q), q).toBeUndefined();
  });
  it('no course: as before', () => { expect(say('Is heading taught?', null)).toEqual({ text: ASK, known: false }); });
});
