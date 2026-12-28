// The fixed rules that sort the coach's words (10-V6.6-CHANGES 4.4; section 12 lines 7 and 11). Invented children; no service is asked.
import { describe, expect, it } from 'vitest';
import type { SortAnswer } from '../src/contracts/reviewAi';
import { shipped as t } from '../src/library';
import { answerAsk, fromAnswer, ideasFor, kindOf, sortWords, type DraftLine, type SortContext } from '../src/v6/review/sort';
import { REVIEW_SAFETY_WORDS } from './support/reviewSafetyWords';

const ctx: SortContext = {
  children: [{ id: 'mira1', name: 'Mira Shah' }, { id: 'mira2', name: 'Mira Iyer' }, { id: 'rehan', name: 'Rehan Khan' }, { id: 'aarav', name: 'Aarav Patil' }], everyone: [{ id: 'zoya', name: 'Zoya Sen' }],
  activities: [{ key: 'lib:gymnastics:gym-1:0', name: 'Beam walk' }, { key: 'lib:gymnastics:gym-1:1', name: 'Roll practice' }], skills: ['balance', 'safe landing'], way: 'said',
};
const sort = (words: string, over: Partial<SortContext> = {}) => sortWords(words, { ...ctx, ...over });
const short = (l: DraftLine) => [l.section, l.student, l.text];

describe('where a sentence goes', () => {
  it('the prototype’s own example', () => {
    const l = sort('Today we worked on balancing. Rehan was hesitant at first but became more confident after the second activity. The beam walk worked really well. I think I spent too much time explaining the first activity. Next time start with music.');
    expect(l.map(short)).toEqual([['class', null, 'Worked on balancing'], ['student', 'rehan', 'Hesitant at first but became more confident after the second activity'], ['class', null, 'Beam walk worked really well'], ['you', null, 'I spent too much time explaining the first activity'], ['next', null, 'Next time start with music']]);
    expect(l[1].skills).toEqual([{ skill: 'Confidence', value: 'up' }]); expect(l[2]).toMatchObject({ activity: { key: 'lib:gymnastics:gym-1:0', name: 'Beam walk' }, worked: true }); expect(l[3].theme).toBe('Explaining for too long');
    expect(l.every(x => x.on && x.source === 'said')).toBe(true); expect(l[1].quote).toBe('Rehan was hesitant at first but became more confident after the second activity.');
  });
  it('the child comes before "next time" and before "I"', () => { expect(sort('Next time give Rehan more paint.').map(short)).toEqual([['student', 'rehan', 'Next time give Rehan more paint']]); expect(sort('I helped Rehan today.')[0].section).toBe('student'); });
  it('"she" right after a child is that child, said to be a guess; not after another sentence', () => {
    expect(sort('Rehan ran. He tried again.')[1]).toMatchObject({ student: 'rehan', guess: true, text: 'Tried again' }); expect(sort('Rehan ran. We sang. He tried again.')[2]).toMatchObject({ section: 'class', student: null });
  });
  it.each([['The roll practice did not work for most.', false], ['Beam walk was a hit.', true], ['The roll practice went badly.', false]])('%s', (words, worked) => expect(sort(words)[0]).toMatchObject({ section: 'class', worked }));
  it('an activity that is not in the plan gets a key of its own', () => expect(sort('The Sock Race worked well.')[0].activity).toEqual({ key: 'own:sock race', name: 'Sock Race' }));
  it('"the class worked hard" is no activity', () => expect(sort('The class worked hard.')[0]).toMatchObject({ activity: null, worked: null }));
  it('nothing the coach said is lost', () => { const w = 'Good energy. Rehan ran! We sang?'; expect(sort(w).map(l => l.quote).join(' ')).toBe(w); });
  it('a time only for words that were said, where the speech service gave one', () => { expect(sort('Good energy.', { second: () => 7 })[0].at).toBe(7); expect(sort('Good energy.')[0].at).toBeNull(); });
  it('written words say so', () => expect(sort('Good energy.', { way: 'wrote' })[0].source).toBe('wrote'));
});

describe('names', () => {
  it('two children in one sentence: each only their part, the other is "a classmate"', () => {
    const l = sort('Rehan was brave on the beam but Aarav needs more practice with balance.'); expect(l.map(short)).toEqual([['student', 'rehan', 'Brave on the beam'], ['student', 'aarav', 'Needs more practice with balance']]);
    expect(l[0].skills).toEqual([{ skill: 'Confidence', value: 'up' }]); expect(l[1].skills).toEqual([{ skill: 'balance', value: 'work' }]);
    expect(sort('Rehan helped Aarav on the mat.').map(short)).toEqual([['student', 'rehan', 'Helped a classmate on the mat'], ['student', 'aarav', 'A classmate helped Aarav on the mat']]);
    expect(sort('Rehan and Aarav were very focused.').map(short)).toEqual([['student', 'rehan', 'Very focused'], ['student', 'aarav', 'Very focused']]);
    for (const x of sort('Rehan, Aarav and Mira Shah shared the ball.')) expect(x.text).not.toMatch(new RegExp(['Rehan', 'Aarav', 'Mira'].filter(n => !{ rehan: 'Rehan', aarav: 'Aarav', mira1: 'Mira' }[x.student!]!.includes(n)).join('|')));
  });
  it('two Miras are asked, with nothing ticked', () => { const [l] = sort('Mira was shy.'); expect(l).toMatchObject({ section: 'student', student: null, on: false, said: 'Mira', ask: ['mira1', 'mira2'], unknown: false }); expect(kindOf(l)).toBe('ask'); });
  it('a full name is not asked', () => expect(sort('Mira Iyer was shy.')[0]).toMatchObject({ student: 'mira2', ask: [] }));
  it.each(['Arav was calm.', 'Meera Shah was calm.', 'आरव शांत था।'])('another spelling is asked, never guessed: %s', w => expect(sort(w)[0]).toMatchObject({ student: null, on: false, section: 'student' }));
  it('a name that is not on the list, or of another class, is asked: anybody, or not a child', () => { for (const n of ['Kiyan', 'Zoya']) expect(sort(`${n} was fast.`)[0]).toMatchObject({ student: null, unknown: true, said: n, on: false }); });
  it('an answer: this child', () => { const l = answerAsk(sort('Mira was shy.'), 0, 'mira2'); expect(l[0]).toMatchObject({ student: 'mira2', ask: [], unknown: false, on: true, text: 'Shy' }); });
  it('one answer for a spelling settles every line with it, also "he" after it; two Miras are asked each time', () => {
    const l = answerAsk(sort('Arav was calm. He tried again. Arav ran fast.'), 0, 'aarav'); expect(l.map(x => [x.student, x.on])).toEqual([['aarav', true], ['aarav', true], ['aarav', true]]);
    const m = answerAsk(sort('Mira was shy. We sang. Mira was brave.'), 0, 'mira1'); expect(m.map(x => x.student)).toEqual(['mira1', null, null]); expect(kindOf(m[2])).toBe('ask');
  });
  it('not a child: the line is about the class; one of two Miras left out: the line goes', () => { expect(answerAsk(sort('Kiyan was fast.'), 0, null)[0]).toMatchObject({ section: 'class', student: null, ask: [], unknown: false, on: true, text: 'Kiyan was fast' }); expect(answerAsk(sort('Mira was shy.'), 0, null)).toEqual([]); });
});

describe('safety words stay with the coach', () => {
  it.each(REVIEW_SAFETY_WORDS)('%s → %s', (words, kind) => expect(sort(words)[0].safety).toBe(kind));
  it('two children: on nobody’s page', () => expect(sort('Rehan hit Aarav.').map(short)).toEqual([['class', null, 'Rehan hit Aarav']]));
  it('never an idea', () => expect(ideasFor(sort('Rehan needs practice with balance and hurt his knee.'), ctx, t)).toEqual([]));
  it('never a skill, a theme or a judgement of an activity', () => expect(sort('Rehan was crying and needs practice with balance.')[0]).toMatchObject({ skills: [], theme: null, worked: null }));
});

describe('ideas', () => {
  it('from ticked lines only, at most four, each with its reason', () => {
    const l = sort('Rehan needs practice with balance. I spent too much time explaining. The beam walk worked well. The roll practice did not work. Aarav was unsure but became more confident.');
    const i = ideasFor(l, ctx, t); expect(i.map(x => x.text)).toEqual(['Give Rehan more time on balance', 'Start with a shorter explanation', 'Bring in the beam walk earlier', 'Change or swap the roll practice']); expect(i.map(x => x.line)).toEqual([l[0].id, l[1].id, l[2].id, l[3].id]);
    l[0].on = false; expect(ideasFor(l, ctx, t).map(x => x.text)).toEqual(['Start with a shorter explanation', 'Bring in the beam walk earlier', 'Change or swap the roll practice', 'Give Aarav another early win']);
  });
  it('no idea for a line that is still a question', () => expect(ideasFor(sort('Mira needs practice with balance.'), ctx, t)).toEqual([]));
});

describe('the answer of review-sort', () => {
  const words = 'Rehan was calm. Arav ran. Good energy.', line = (o: object) => ({ id: 'l0', section: 'student', text: 'Was calm', quote: 'Rehan was calm.', from: 0, to: 15, student: 'rehan', ask: [], unknown: null, guess: false, activity: null, worked: null, skills: [], theme: null, safety: null, ...o });
  const answer = (lines: object[], more: Partial<SortAnswer> = {}): SortAnswer => ({ lines: lines as SortAnswer['lines'], ideas: [], rest: [], ...more });
  it('its lines, and by the fixed rules what it made nothing of', () => {
    const r = fromAnswer(answer([line({})], { rest: [{ quote: 'Arav ran.', from: 16, to: 25 }, { quote: 'Good energy.', from: 26, to: 38 }] }), words, ctx); expect(r.lines.map(l => [l.section, l.student, l.quote])).toEqual([['student', 'rehan', 'Rehan was calm.'], ['student', null, 'Arav ran.'], ['class', null, 'Good energy.']]);
  });
  it('a child it named although the coach said another spelling is asked', () => expect(fromAnswer(answer([line({ student: 'aarav', quote: 'Arav ran.', from: 16, to: 25, text: 'Ran' })]), words, ctx).lines[0]).toMatchObject({ student: null, on: false, said: 'Arav', ask: ['aarav'] }));
  it('its ideas are never ticked, and go with their line', () => {
    const r = fromAnswer(answer([line({})], { ideas: [{ text: 'Give Rehan a harder beam', line: 'l0' }] }), words, ctx); expect(r.ideas).toEqual([{ key: 'ai0', text: 'Give Rehan a harder beam', line: r.lines[0].id }]);
    expect(ideasFor(r.lines, ctx, t, r.ideas)).toHaveLength(1); r.lines[0].on = false; expect(ideasFor(r.lines, ctx, t, r.ideas)).toEqual([]);
  });
});
