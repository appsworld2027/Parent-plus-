// V6-R-31 (ruling P125, 24 Dec 2026): a parent reads only what the coach said. The course's answers are drafts for the coach, who changes and sends them. Fictional data only.
import { describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, courseHeld, loadPack, loadPackResult } from '../src/curriculum';
import { createLibrary } from '../src/library';
import { answerFor, assemble, draftPage, readExtra } from '../src/v6/parent/page';
import { draftAnswer } from '../src/v6/parent/courseAnswers';

const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }), ASK = lib.text('profprev.coach-will-answer');
const page = (subject: string, answers: Record<string, string> | null = null) => assemble(draftPage({ activity: 'x', about: 'x', age_group: '5 to 12', area: 'Indiranagar', price_note: '₹2,000 a month' }, {}, 'Ananya'), readExtra({ name: 'Ananya', subject, classes: [{ name: 'Beginners', day: 1, time: '16:00' }] }), { ref: null, address: '', answers });

describe('what a parent reads', () => {
  it.each(ALL_PACK_CODES)('%s: no question of the course brings the course’s words', async code => {
    const { pack } = await loadPackResult(code), words = pack.parentQuestions!.map(q => q.text);
    for (const q of pack.parentQuestions!) { const a = answerFor(q.title, page(code), lib); for (const w of words) expect(a.text, q.title).not.toContain(w); if (!a.known) expect(a.text).toBe(ASK); }
  });
  it('what the coach saved in their own words is said, even when it began as the course’s', async () => { const buy = (await loadPack('drawing')).parentQuestions!.find(q => q.title === 'What should we buy?')!; expect(answerFor(buy.title, page('drawing', { bring: buy.text }), lib)).toEqual({ text: buy.text, known: true }); });
});
describe('the draft for the coach', () => {
  it.each(ALL_PACK_CODES)('%s: each question gets the answer of its own course, unless the answer speaks of the coach as somebody else', async code => {
    const { pack } = await loadPackResult(code); expect(pack.code).toBe(courseHeld(code) ? 'general' : code); for (const q of pack.parentQuestions!) expect(draftAnswer(q.title, pack), q.title).toBe(/\bcoach/i.test(q.text) ? null : q.text);
  });
  it('another subject’s answer never appears', async () => {
    const all = await Promise.all(ALL_PACK_CODES.filter(c => !courseHeld(c)).map(c => loadPack(c)));
    for (const mine of all) { const own = mine.parentQuestions!.map(q => q.text); for (const other of all) for (const q of other.parentQuestions!) { const a = draftAnswer(q.title, mine); if (a) expect(own, `${mine.code}: ${q.title}`).toContain(a); } }
  });
  it('a trial, safety in general, money, health and anything the course does not ask bring no draft', async () => {
    for (const code of ['drawing', 'football', 'yoga', 'cricket'] as const) for (const q of ['Is there a trial class on Saturday?', 'Can we try a class?', 'Is it safe?', 'What are the fees?', 'What are the timings?', 'Do you teach at home?', 'home?', 'My child has asthma, is it safe?', 'My child has a heart problem', 'Is there parking?', 'Can I watch?', 'How many children are in a class?', 'Are you certified?', '???', '']) expect(draftAnswer(q, await loadPack(code)), `${code}: ${q}`).toBeNull();
    expect(draftAnswer('Is heading taught?', null)).toBeNull();
  });
  it('a question of another kind is another question (review P297 of #828)', async () => {
    for (const code of ALL_PACK_CODES) { const pack = await loadPack(code); for (const q of ['Will he get hurt?', 'Do children get hurt?', 'Could something hurt?', 'How do I join?', 'Will there be a test?']) expect(draftAnswer(q, pack), `${code}: ${q}`).toBeNull(); }
    for (const code of ['cricket', 'badminton'] as const) expect(draftAnswer('What should we buy?', await loadPack(code)), code).toBeNull(); expect(draftAnswer('What should we buy?', await loadPack('drawing'))).toContain('two pencils');
  });
  it('other words for the same question are understood, half a likeness is not', async () => {
    const f = await loadPack('football'), id = (q: string) => f.parentQuestions!.find(x => x.text === draftAnswer(q, f))?.id;
    expect(id('Do you teach heading?')).toBe('fb-q-1'); expect(id('which shoes?')).toBe('fb-q-2'); expect(id('Do they need shin pads?')).toBe('fb-q-3');
    for (const q of ['Is heading allowed at the match?', 'Do you sell shoes and socks?', 'hot lunch?', 'child']) expect(id(q), q).toBeUndefined();
  });
});
