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
    expect(sort('Rehan helped Aarav on the mat.').map(short)).toEqual([['student', 'rehan', 'Helped a classmate on the mat'], ['student', null, 'A classmate helped Aarav on the mat']]); /* not the one who does it: asked (P314, 28 Dec 2026) */
    expect(sort('Rehan and Aarav were very focused.').map(short)).toEqual([['student', 'rehan', 'Very focused'], ['student', 'aarav', 'Very focused']]);
    for (const x of sort('Rehan, Aarav and Mira Shah shared the ball.')) expect(x.text).not.toMatch(new RegExp(['Rehan', 'Aarav', 'Mira'].filter(n => !{ rehan: 'Rehan', aarav: 'Aarav', mira1: 'Mira' }[x.student!]!.includes(n)).join('|')));
  });
  it('two Miras are asked, with nothing ticked', () => { const [l] = sort('Mira was shy.'); expect(l).toMatchObject({ section: 'student', student: null, on: false, said: 'Mira', ask: ['mira1', 'mira2'], unknown: false }); expect(kindOf(l)).toBe('ask'); });
  it('a full name is not asked', () => expect(sort('Mira Iyer was shy.')[0]).toMatchObject({ student: 'mira2', ask: [] }));
  it.each(['Arav was calm.', 'Meera Shah was calm.', 'आरव शांत था।'])('another spelling of one child is a guess, never sure: %s', w => expect(sort(w)[0]).toMatchObject({ guess: true, on: true, section: 'student' }));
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
    const r = fromAnswer(answer([line({})], { rest: [{ quote: 'Arav ran.', from: 16, to: 25 }, { quote: 'Good energy.', from: 26, to: 38 }] }), words, ctx); expect(r.lines.map(l => [l.section, l.student, l.quote])).toEqual([['student', 'rehan', 'Rehan was calm.'], ['student', 'aarav', 'Arav ran.'], ['class', null, 'Good energy.']]);
  });
  it('a child it named although the coach said another spelling is a guess', () => expect(fromAnswer(answer([line({ student: 'aarav', quote: 'Arav ran.', from: 16, to: 25, text: 'Ran' })]), words, ctx).lines[0]).toMatchObject({ student: 'aarav', guess: true, on: true, said: 'Arav', ask: [] }));
  it('its ideas are never ticked, and go with their line', () => {
    const r = fromAnswer(answer([line({})], { ideas: [{ text: 'Give Rehan a harder beam', line: 'l0' }] }), words, ctx); expect(r.ideas).toEqual([{ key: 'ai0', text: 'Give Rehan a harder beam', line: r.lines[0].id }]);
    expect(ideasFor(r.lines, ctx, t, r.ideas)).toHaveLength(1); r.lines[0].on = false; expect(ideasFor(r.lines, ctx, t, r.ideas)).toEqual([]);
  });
});

describe('found by the reviewer (P358) and the tester (P351)', () => {
  const kids = (...names: string[]) => ({ children: names.map(n => ({ id: n, name: n })), everyone: [] });
  it.each(['Rehan kicked Aarav during football.', 'Rehan kicked him after football.', 'Rehan kicked the ball at Aarav’s face.'])('H3 marked: %s', w => expect(sort(w)[0].safety).toBe('harm'));
  it('H6 two names that sound alike: one question for each, each as it was said', () => {
    const l = sort('Meera was shy but Mira was confident.', kids('Mira Shah', 'Meera Joshi')); expect(l.map(x => [x.said, x.text, x.on])).toEqual([['Meera', 'Shy', false], ['Mira', 'Confident', false]]);
    const a = answerAsk(l, 0, 'Meera Joshi'); expect(a.map(x => x.student)).toEqual(['Meera Joshi', null]); expect(sort('Mira hit Meera.', kids('Mira Shah', 'Meera Joshi'))[0].text).toBe('Mira hit Meera');
  });
  it('H7 a first name of the list with another surname is one question', () => { const l = sort('Rehan Shah was shy.', kids('Rehan Khan')); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ student: null, on: false, said: 'Rehan Shah', text: 'Shy' }); });
  it.each(['Rehan helped a boy who was shy.', 'Rehan helped a boy who was shy and nervous.', 'Rehan calmed a nervous friend.', 'Rehan said Aarav was distracted.', 'Two boys around Rehan were distracted.', 'Rehan kept the others focused.', 'Rehan played with a shy friend.', 'Rehan was calm. He helped a girl who was unsure.'])('another person’s difficulty is no skill of the child: %s', w => { for (const l of sort(w)) expect(l.skills, l.text).toEqual([]); });
  it.each(['Rehan helped the shy ones.', 'Rehan played with a new student who was shy.', 'Rehan saw that nobody was focused.', 'Rehan said they were distracted.', 'Rehan comforted his cousin, still nervous.', 'Rehan made his group confident.', 'Rehan pushed the shy players to try.'])('nor of others by another word: %s', w => { for (const l of sort(w)) expect(l.skills, l.text).toEqual([]); });
  it.each([['Rehan is a shy boy.', 'work'], ['Rehan is a very confident child.', 'up'], ['Rehan was the most focused kid today.', 'up'], ['Rehan was more focused than everyone.', 'up'], ['Rehan was distracted by his friends.', 'work'], ['Rehan was distracted by Aarav.', 'work']] as const)('the child’s own, beside others: %s', (w, v) => expect(sort(w)[0].skills.map(x => x.value)).toEqual([v]));
  it.each([
    ['aur', 'warm up accha tha sab bacche hall mein bhage aur music sabko pasand aaya aur rehan aaj bahut confident tha aur aarav gir gaya aur thoda roya aur mira shah beam par bahut brave thi aur humne samundar ka gaana gaya sabne saath mein taali bajayi aur khel bhi khela bahut maza aaya sabko'],
    ['और', 'वार्म अप अच्छा रहा सब बच्चे हॉल में भागे और म्यूज़िक सबको पसंद आया और rehan आज बहुत confident रहा और aarav गिर गया और थोड़ा रोया और mira shah बीम पर बहुत brave रही और हमने समुंदर का गाना गाया और सबने साथ में ताली बजाई और खेल भी खेला और बहुत मज़ा आया सबको आज'],
    ['no joining word', 'the warm up was good the kids liked the music and the big hall rehan was very confident today aarav fell down near the ladder mira shah was brave on the beam the whole class sang a song about the sea with many voices next time i will start with a shorter warm up more mats more water'],
  ])('the same with %s: the others keep their lines, the fall is asked', (_w, w) => {
    expect(w.length).toBeGreaterThan(240); const l = sort(w); expect(l.map(x => x.quote).join(' ')).toBe(w); expect(l.find(x => x.student === 'rehan')?.safety).toBeNull(); expect(l.find(x => x.student === 'mira1')?.safety).toBeNull();
    const fall = l.filter(x => x.safety); expect(fall.length).toBeGreaterThan(0); expect(fall.some(x => x.ask.join() === 'aarav')).toBe(true); for (const x of fall) { expect(x.student).toBeNull(); expect(x.quote).not.toMatch(/rehan|mira/); }
  });
  // P358, 28 Dec 2026: the cut must not take the fall from the child who fell, nor give it to the next one.
  const START = 'the warm up was good and the kids liked the music and we used the big hall for the first time this week ', END = ' and we sang a song at the end and next time i will bring more mats for everybody in the class', HINDI = 'aaj class acchi thi aur sab bacche khush the aur humne bada hall use kiya pehli baar is hafte mein ', HINDI_END = ' aur ant mein gaana gaaya aur agli baar main zyada mats launga sab ke liye';
  it.each([
    [START + 'and rehan climbed the bars and fell and hurt his knee and mira shah was brave' + END, 'rehan', /climbed the bars and fell and hurt his knee/, /mira/],
    [START + 'and rehan slipped on the mat and hurt himself and then aarav did a good roll' + END, 'rehan', /slipped on the mat and hurt himself/, /aarav/],
    [START + 'rehan jumped and landed on his wrist and it was hurting and aarav was shy' + END, 'rehan', /landed on his wrist/, /aarav/],
    [HINDI + 'rehan gir gaya aur rone laga aur mira shah ne accha kiya aur aarav focused tha' + HINDI_END, 'rehan', /gir gaya aur rone laga/, /mira|aarav/],
    [HINDI + 'rehan daud raha tha aur gir gaya aur ghutne mein chot lagi aur mira shah ne help ki' + HINDI_END, 'rehan', /daud raha tha aur gir gaya/, /mira/],
    [HINDI + 'rehan khush tha phir gir gaya aur mira shah ne bahut accha kiya beam par' + HINDI_END, 'rehan', /khush tha phir gir gaya/, /mira/],
  ] as const)('the fall stays with the child who fell: %#', (w, who, words, not) => {
    const l = sort(w); expect(l.map(x => x.quote).join(' ')).toBe(w); const fall = l.filter(x => x.safety); expect(fall.some(x => x.ask.join() === who && words.test(x.quote!)), JSON.stringify(fall.map(x => [x.ask, x.quote]))).toBe(true); for (const x of fall) { expect(x.student).toBeNull(); expect(x.quote).not.toMatch(not); }
  });
  it('two who fell and cried: asked for neither the next child nor nobody', () => { const l = sort(START + 'and rehan and aarav fell down together and cried and mira shah was brave' + END), fall = l.filter(x => x.safety); expect(fall).toHaveLength(1); expect(fall[0].quote).toMatch(/rehan and aarav fell down together and cried/); expect(fall[0].quote).not.toMatch(/mira/); expect(fall[0].student).toBeNull(); });
  it('two who fell together, and who did it to whom, are never pulled apart', () => { const pad = 'the warm up was good the kids liked the music and the big hall and we used every mat we have in the room today and it was loud and long and fun '.repeat(2); for (const [part, both] of [['rehan aur aarav gir gaye', /rehan aur aarav/], ['rehan and aarav fell down', /rehan and aarav/], ['rehan pushed aarav near the ladder', /rehan pushed aarav/], ['the boy next to aarav fell down', /next to aarav fell/]] as const) expect(sort(pad + part).find(x => x.safety)?.quote, part).toMatch(both); });
  it('a long note without stops and one fall: the other children keep their lines', () => {
    const w = 'the warm up was good and the kids liked the music and rehan was very confident today and aarav fell down and cried a little and mira shah was brave on the beam and we all sang a song about the sea and next time i will start with a shorter warm up and more mats'; expect(w.length).toBeGreaterThan(240);
    const l = sort(w); expect(l.map(x => x.quote).join(' ')).toBe(w); expect(l.find(x => x.student === 'rehan')?.skills).toEqual([{ skill: 'Confidence', value: 'up' }]); expect(l.find(x => x.student === 'rehan')?.text).toBe('Very confident today'); expect(l.some(x => x.student === 'mira1')).toBe(true); expect(l.filter(x => x.safety).every(x => !x.student && x.ask.join() !== 'rehan')).toBe(true);
  });
  it.each([['Rehan helped Aarav and was confident.', 'up'], ['Rehan was shy with the other children.', 'work'], ['Rehan helped a boy who was shy, but was distracted himself.', 'work']] as const)('what is said of the child stays: %s', (w, v) => expect(sort(w)[0].skills.map(s => s.value)).toEqual([v]));
  it('H8 each child keeps all of their part', () => {
    const l = sort('Rehan was shy at first but became confident and Aarav was tired.'); expect(l.map(short)).toEqual([['student', 'rehan', 'Shy at first but became confident'], ['student', 'aarav', 'Tired']]); expect(l[0].skills).toEqual([{ skill: 'Confidence', value: 'up' }]); expect(ideasFor(l, ctx, t).map(i => i.text)).toEqual(['Give Rehan another early win']);
  });
  it('M10 a skill only for whom the clause is about', () => { const l = sort('Rehan was shy with Aarav but confident with Zoya.', { ...kids('Rehan', 'Aarav', 'Zoya') }); expect(l.map(x => [x.student, x.skills.length])).toEqual([['Rehan', 1]] /* with whom needs no line (P314) */); });
  it.each([['no longer confident', 'work'], ['has no focus', 'work'], ['needed help with focus', 'work'], ['needed more focus', 'work'], ['had trouble with focus', 'work'], ['was not confident', 'work'], ['is no longer shy', 'up'], ['was less nervous', 'up'], ['was more confident', 'up'],
    ['was not shy today', null], ['was not nervous at all', null], ['never lost focus', null], ['was not distracted', null], ['didn’t struggle with focus', null], ['did not need help with focus', null], ['had no trouble with focus', null]] as const)('M8, 15026 "Rehan %s" → %s', (w, v) => expect(sort(`Rehan ${w}.`)[0].skills[0]?.value ?? null).toBe(v));
  it.each([['I think the beam walk did not work.', false], ['The beam walk never worked.', false], ['The beam walk went on too long.', false], ['The beam walk went wrong.', false], ['I think the beam walk worked well.', true]])('M9 %s', (w, worked) => expect(sort(w)[0]).toMatchObject({ activity: { name: 'Beam walk' }, worked }));
  it('M11 dictation without a stop is cut to what the database takes', () => { const w = 'we ran and jumped around the hall '.repeat(60).trim().replaceAll(' and ', ' '), l = sort(w); expect(l.length).toBeGreaterThan(3); for (const x of l) expect(x.quote!.length).toBeLessThanOrEqual(500); expect(l.map(x => x.quote).join(' ')).toBe(w); });
  it('M12 a small i is the coach', () => expect(sort('i spent too much time explaining.')[0].section).toBe('you'));
  it('"I did not talk too long" gives no theme', () => expect(sort('I did not talk too long.')[0].theme).toBeNull());
  it('one of two Miras twice in a sentence: asked each time', () => { const l = sort('Mira was brave and Mira was shy.'); expect(l.map(x => [x.said, x.text])).toEqual([['Mira', 'Brave'], ['Mira', 'Shy']]); expect(answerAsk(l, 0, 'mira1').map(x => x.student)).toEqual(['mira1', null]); });
  it('an ordinary word asks nothing (P351); where a person stands it does or is the child', () => { const joy = { children: [{ id: 'joy', name: 'Joy' }, { id: 'rose', name: 'Rose' }], everyone: [] }; expect(sort('We had joy today and drew a rose.', joy).map(l => [l.section, l.ask.length, l.unknown])).toEqual([['class', 0, false]]); expect(sort('Joy was brave.', joy)[0]).toMatchObject({ student: 'joy', guess: false }); /* with a capital, where a person stands (P314, 28 Dec 2026) */ expect(sort('We sang with rose.', joy)[0].section).toBe('student'); });
});

describe('"she" that the service could not place', () => {
  const words = 'Rehan ran. She tried again.', ask = (over: object = {}) => fromAnswer({ lines: [{ id: 'l0', section: 'student', text: 'Tried again', quote: 'She tried again.', from: 11, to: 27, student: null, ask: ['rehan'], unknown: null, guess: true, activity: null, worked: null, skills: [], theme: null, safety: null, ...over }], ideas: [], rest: [] } as unknown as SortAnswer, words, ctx).lines[0];
  it('is asked with the word the coach said, and is on nobody’s page before the answer', () => expect(ask()).toMatchObject({ student: null, on: false, ask: ['rehan'], said: 'she' }));
  it('once the coach has answered it is no guess any more', () => { expect(answerAsk([ask()], 0, 'rehan')[0]).toMatchObject({ student: 'rehan', guess: false, on: true }); expect(answerAsk([ask()], 0, null)[0]).toMatchObject({ student: null, guess: false }); });
});
