// What the coach checked becomes one save (10-V6.6-CHANGES 4.3): only ticked lines, nothing unanswered, nothing invented. Invented children.
import { describe, expect, it } from 'vitest';
import type { ClassMemoryRow } from '../src/contracts/classReview';
import { shipped as t } from '../src/library';
import { withHanded, activitiesToAsk, addLine, countKept, editLine, nextSkill, newDraft, nextIdeas, questions, tapActivity, tapChild, toSave, waitingLines, type DraftFacts, type ReviewDraft } from '../src/v6/review/draft';
import { answerAsk, sortWords } from '../src/v6/review/sort';

const facts: DraftFacts = {
  children: [{ id: 'mira1', name: 'Mira Shah' }, { id: 'mira2', name: 'Mira Iyer' }, { id: 'rehan', name: 'Rehan Khan' }], everyone: [], activities: [{ key: 'lib:gymnastics:g:0', name: 'Beam walk' }, { key: 'lib:gymnastics:g:1', name: 'Roll practice' }], done: [], skills: ['balance'], pack: 'gymnastics', topic: 'Balancing', course: 'gymnastics', month: 1, week: 2, lesson: 'Balance basics',
};
const about = { session: 's1', batch: 'b1', name: 'Saplings', startsAt: '2026-12-21T10:30:00Z', endsAt: '2026-12-21T11:30:00Z' };
const draft = (words = '', more: Partial<ReviewDraft> = {}): ReviewDraft => ({ ...newDraft(about), mode: 'voice', step: 'review', words, lines: sortWords(words, { ...facts, way: 'said' }), ...more });

describe('what is saved', () => {
  it('only ticked lines, each in its place', () => {
    const d = draft('Good energy. Rehan needs practice with balance. I spent too much time explaining.'); d.lines[0].on = false; const s = toSave(d, facts, t);
    expect(s.lines).toEqual([expect.objectContaining({ section: 'student', student: 'rehan', source: 'said', quote: 'Rehan needs practice with balance.', body: 'Needs practice with balance' })]);
    expect(s.skills).toEqual([{ note: s.lines[0].id, pack: 'gymnastics', skill: 'balance', value: 'work' }]); expect(s.reflections).toEqual([expect.objectContaining({ body: 'I spent too much time explaining', theme: 'Explaining for too long' })]);
    expect(s.review).toMatchObject({ session: 's1', mode: 'voice', topic: 'Balancing', course: 'gymnastics', course_month: 1, course_week: 2, lesson: 'Balance basics' }); expect(s.base).toBe(0); expect(s.shown.children).toEqual({ rehan: 'Rehan Khan' });
  });
  it('an idea only after its tap, with the words it came from', () => {
    const d = draft('Rehan needs practice with balance.'), [i] = nextIdeas(d, facts, t); expect(toSave(d, facts, t).lines).toHaveLength(1); d.ideas = { ...d.ideas, [i.key]: 'on' };
    expect(toSave(d, facts, t).lines[1]).toMatchObject({ section: 'next', source: 'added', body: 'Give Rehan more time on balance', quote: null }); d.lines[0].on = false; expect(toSave(d, facts, t).lines).toEqual([]);
  });
  it('a question that is open counts, and its line is not saved', () => { const d = draft('Mira was shy.'); expect(questions(d)).toBe(1); expect(countKept(d, facts, t)).toBe(0); d.lines = answerAsk(d.lines, 0, 'mira1'); expect(questions(d)).toBe(0); expect(countKept(d, facts, t)).toBe(1); });
  it('taps alone are a review', () => { const d = { ...draft(), mode: 'taps' as const, aim: 'yes' as const }; expect(countKept(d, facts, t)).toBe(1); expect(toSave(d, facts, t)).toMatchObject({ lines: [], review: { mode: 'taps', aim: 'yes' } }); });
  it('nothing is nothing', () => expect(countKept({ ...draft(), mode: 'taps' }, facts, t)).toBe(0));
  it('added to a saved review: its id and revision, and its answers stay unless there are new ones', () => { const d = draft('Good energy.', { id: 'r9', base: 3, before: { aim: 'yes', pace: 'long' }, pace: 'right' }); expect(toSave(d, facts, t)).toMatchObject({ base: 3, review: { id: 'r9', aim: 'yes', pace: 'right' } }); });
});
describe('moments that wait', () => {
  const row = { review: null, notes: [{ id: 'n1', section: 'student', student: 'rehan', student_name: 'Rehan Khan', activity_key: null, activity_name: null, worked: null, body: 'Walked alone', source: 'moment', quote: 'Rehan walked alone', at_seconds: null, edited: false, safety: null, capture: 'c1', created_at: '', skills: [] }], reflections: [{ id: 'y1', body: 'Be calmer', theme: null, source: 'moment', quote: null, at_seconds: null, capture: 'c2', created_at: '' }] } as unknown as ClassMemoryRow;
  it('stand among the lines; untouched they join by themselves, taken off they go, changed they are sent', () => {
    const d = { ...draft(), lines: waitingLines(row) }; expect(countKept(d, facts, t)).toBe(2); expect(toSave(d, facts, t)).toMatchObject({ lines: [], reflections: [], review: {} }); expect(toSave(d, facts, t).review.removed).toBeUndefined();
    d.lines[0].on = false; expect(toSave(d, facts, t).review.removed).toEqual(['n1']);
    const e = { ...draft(), lines: editLine(waitingLines(row), 'n1', 'Walked the beam alone') }; expect(toSave(e, facts, t).lines).toEqual([expect.objectContaining({ id: 'n1', body: 'Walked the beam alone', edited: true, source: 'moment' })]);
  });
  it('a waiting line that was removed is named, a new one just goes', () => { const d = { ...draft('Good energy.'), lines: [...waitingLines(row)] }; d.gone = ['n1']; d.lines = d.lines.filter(l => l.id !== 'n1'); expect(toSave(d, facts, t).review.removed).toEqual(['n1']); });
});
describe('taps', () => {
  it('a child nobody mentioned', () => { const l = tapChild([], 'rehan', 'joined', t); expect(l[0]).toMatchObject({ student: 'rehan', source: 'tapped', text: 'Joined in well', skills: [{ skill: 'Engagement', value: 'up' }], quote: null }); });
  it('did it work: the ticked activities, all of them when none was ticked, not one the words spoke of', () => {
    expect(activitiesToAsk(draft(), facts).map(a => a.name)).toEqual(['Beam walk', 'Roll practice']); expect(activitiesToAsk(draft(), { ...facts, done: ['lib:gymnastics:g:1'] }).map(a => a.name)).toEqual(['Roll practice']); expect(activitiesToAsk(draft('The beam walk worked well.'), facts).map(a => a.name)).toEqual(['Roll practice']);
    let l = tapActivity([], facts.activities[0], true, t); expect(toSave({ ...draft(), lines: l }, facts, t).lines[0]).toMatchObject({ section: 'class', activity_key: 'lib:gymnastics:g:0', worked: true, source: 'tapped' }); expect(activitiesToAsk({ ...draft(), lines: l }, facts)).toHaveLength(2);
    l = tapActivity(l, facts.activities[0], false, t); expect(l).toHaveLength(1); expect(l[0].worked).toBe(false); expect(tapActivity(l, facts.activities[0], false, t)).toEqual([]);
  });
  it('a skill: going well, needs practice, gone', () => { const l = draft('Rehan was brave.').lines; const a = nextSkill(l, l[0].id, 'Confidence'); expect(a[0].skills[0].value).toBe('work'); expect(nextSkill(a, l[0].id, 'Confidence')[0].skills).toEqual([]); });
});
describe('changing a line', () => {
  it('said and then changed is marked so; the exact words stay', () => { const l = draft('Good energy.').lines, e = editLine(l, l[0].id, 'Great energy'); expect(e[0]).toMatchObject({ text: 'Great energy', edited: true, quote: 'Good energy.' }); });
  it('an empty line goes', () => { const l = addLine([], 'class', null); expect(editLine(l, l[0].id, '  ')).toEqual([]); });
  it('a safety word that is typed is marked too', () => { const l = addLine([], 'student', 'rehan'); expect(editLine(l, l[0].id, 'He hurt his knee')[0].safety).toBe('injury'); });
});

it('only an idea the AI service gave is called one, on the screen and when it is saved (15039)', () => {
  const d = draft('Rehan needs practice with balance.'); expect(nextIdeas(d, facts, t)[0].ai).toBeFalsy(); d.offered = [{ key: 'g1', text: 'Start on the floor line', line: d.lines[0].id }]; const [i] = nextIdeas(d, facts, t); expect(i).toMatchObject({ key: 'g1', ai: true });
  d.ideas = { g1: 'on' }; expect(toSave(d, facts, t).lines[1]).toMatchObject({ source: 'ai_idea', body: 'Start on the floor line', quote: 'Rehan needs practice with balance.' });
});

it('an idea that was added before Record hands more over keeps its true source (15039)', () => {
  const d = draft('Rehan needs practice with balance.'), [i] = nextIdeas(d, facts, t); d.ideas = { [i.key]: 'on' }; const mine = withHanded({ ...d, step: 'review' }, { words: 'More words' }, facts, t).lines.at(-1)!; expect(mine).toMatchObject({ section: 'next', text: i.text, source: 'added', quote: null });
  d.offered = [{ key: 'g1', text: 'Start on the floor line', line: d.lines[0].id }]; d.ideas = { g1: 'on' }; expect(withHanded({ ...d, step: 'review' }, { words: 'More words' }, facts, t).lines.at(-1)).toMatchObject({ source: 'ai_idea', quote: 'Rehan needs practice with balance.' });
});
