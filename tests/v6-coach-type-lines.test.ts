// What a coach type puts into V6's own places on Today (V6-PER-01 to 13; 06-CONTENT-LIBRARY section 9): words from the library through the picker, never a card V6 does not have and never a door that is shut.
import { describe, expect, it } from 'vitest';
import { COACH_TYPE_IDS, coachTypeErrors, type CoachTypeId } from '../src/curriculum';
import { createLibrary } from '../src/library';
import { ENTRIES } from '../src/library/coachTypes';
import { doorIdea, emptyLine, ideaLine, nextStep, type Can } from '../src/v6/coachType/lines';
import { ROUTES } from '../src/v6/shell/routes';

const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing & Art' }), t = (key: string) => lib.text(key as never);
const owner: Can = { owns: true, grows: true, hasClasses: true, session: 's1' }, coach: Can = { ...owner, owns: false, grows: false }, admin: Can = { ...owner, owns: false };
const canOf = (type: CoachTypeId) => (type === 'invited' || type === 'assistant' ? coach : type === 'academy_admin' ? admin : owner);
/** The stages where V6 has a next-step card that words can stand in. */
const CARDS = [2, 4, 5, 6, 9, 12] as const;

describe('the library', () => {
  it('has all 13, each under its own name and fit to show', () => { expect(Object.keys(ENTRIES).sort()).toEqual([...COACH_TYPE_IDS].sort()); for (const id of COACH_TYPE_IDS) { expect(ENTRIES[id].coachType).toBe(id); expect(coachTypeErrors(ENTRIES[id]), id).toEqual([]); } });
  it('every line opens a screen that exists', () => { for (const e of Object.values(ENTRIES)) for (const l of [...e.nextActions, ...e.tips, ...e.growthIdeas, ...e.emptyStates]) if (l.goTo) expect(ROUTES, l.id).toHaveProperty(l.goTo); });
  it('the coach V6 itself draws reads V6’s own words, letter for letter', () => {
    const says = (type: CoachTypeId, stage: number) => { const s = nextStep(ENTRIES[type], stage, owner)!; return [s.title, s.text, s.to]; };
    expect(says('independent', 2)).toEqual([t('today.tell-us-when-you-teach'), t('today.voice-photo-text-or-manual'), 'b_schedule']);
    expect(says('independent', 4)).toEqual([t('today.turn-them-into-a-class'), t('today.tell-us-when-you-teach-and-we-group-everyone'), 'b_schedule']);
    expect(says('independent', 5)).toEqual([t('today.pick-a-course-for-these-classes'), t('today.a-ready-to-review-plan-that-fits-your-style'), 'roadmap']);
    for (const type of ['independent', 'new_no_students'] as const) expect(says(type, 6)).toEqual([t('today.add-your-first-students'), t('today.your-course-is-ready-for-them'), 'addstudents']);
    expect(says('independent', 9)).toEqual([t('today.share-how-it-went'), t('today.quick-voice-or-type-parents-hear-from-you-no'), 'feedback']);
    expect(says('returning', 12)).toEqual([t('today.pick-up-with-your-next-class'), t('today.your-plan-is-ready-when-you-are'), 'plan']);
    const e = emptyLine(ENTRIES.independent, 'students', 2)!; expect([e.title, e.text]).toEqual([t('today.picture-your-students-here'), t('today.bring-them-in-when-you-re-ready')]);
  });
});
describe('the next step', () => {
  it.each(COACH_TYPE_IDS)('%s has one of its own wherever V6 draws the card', type => {
    for (const stage of CARDS) { const s = nextStep(ENTRIES[type], stage, canOf(type)); expect(s, `${type} ${stage}`).not.toBeNull(); expect(ENTRIES[type].nextActions.map(l => l.id)).toContain(s!.id); }
  });
  it('the types do not all read the same', () => { for (const stage of CARDS) expect(new Set(COACH_TYPE_IDS.map(id => nextStep(ENTRIES[id], stage, canOf(id))!.title)).size, String(stage)).toBeGreaterThan(8); });
  it('never opens what only the owner may do, or what belongs to the business', () => {
    for (const e of Object.values(ENTRIES)) for (const stage of CARDS) { const to = nextStep(e, stage, coach)?.to; if (to) expect(['addstudents', 'b_schedule', 'roadmap', 'page', 'share', 'sim', 'glance', 'kit', 'growth']).not.toContain(to); }
    expect(nextStep(ENTRIES.full_time, 6, admin)).toBeNull();
  });
  it('an administrator is never sent to mark attendance: the database refuses them (QA-DEF-13318)', () => { const e = { ...ENTRIES.academy_admin, nextActions: ENTRIES.independent.nextActions.filter(l => l.goTo === 'attendance').map(l => ({ ...l, tags: { stages: [6 as const] } })) }; expect(e.nextActions).toHaveLength(1); expect(nextStep(e, 6, admin)).toBeNull(); expect(nextStep(e, 6, coach)?.to).toBe('attendance'); });
  it('a line about classes is not said while there are none', () => { expect(nextStep(ENTRIES.invited, 4, { ...coach, hasClasses: false })).toBeNull(); expect(nextStep(ENTRIES.academy_admin, 4, { ...admin, hasClasses: false })?.to).toBe('students'); });
  it('opens the next class itself; with none, the plan alone or the classes', () => {
    expect(nextStep(ENTRIES.returning, 12, owner)?.params).toEqual({ session: 's1' }); expect(nextStep(ENTRIES.returning, 12, { ...owner, session: null })).toMatchObject({ to: 'plan', params: {} });
    const e = { ...ENTRIES.independent, nextActions: [{ id: 'x-1', title: 'A', text: 'B', goTo: 'class', tags: { stages: [6 as const] } }] };
    expect(nextStep(e, 6, owner)).toMatchObject({ to: 'class', params: { session: 's1' } }); expect(nextStep(e, 6, { ...owner, session: null })).toMatchObject({ to: 'classes', params: {} });
  });
  it('a line made for another stage, or one that opens nothing known, is left out: V6’s own words stay', () => {
    const only = (goTo: string | undefined, stages: number[]) => ({ ...ENTRIES.independent, nextActions: [{ id: 'x-1', title: 'A', text: 'B', goTo, tags: { stages: stages as never } }] });
    expect(nextStep(only('plan', [7]), 6, owner)).toBeNull(); expect(nextStep(only('moon', [6]), 6, owner)).toBeNull(); expect(nextStep(only(undefined, [6]), 6, owner)).toBeNull(); expect(nextStep(null, 6, owner)).toBeNull();
  });
});
describe('tips and growth ideas (V6-R-38)', () => {
  const ask = (type: CoachTypeId, list: 'tips' | 'growthIdeas', history: { id: string; state: string; date: string; times?: number }[], date = '2026-12-24') => ideaLine(ENTRIES[type], list, { coachId: 'c1', date, history });
  it.each(COACH_TYPE_IDS)('%s: one put aside twice never returns, on any day', type => {
    for (const list of ['tips', 'growthIdeas'] as const) { const gone = ENTRIES[type][list][0].id;
      for (let d = 1; d <= 28; d++) expect(ask(type, list, [{ id: gone, state: 'not_relevant', date: '2026-01-01', times: 2 }], `2026-12-${String(d).padStart(2, '0')}`)?.id).not.toBe(gone); }
  });
  it('all put aside: nothing, never one of them again', () => expect(ask('independent', 'tips', ENTRIES.independent.tips.map(l => ({ id: l.id, state: 'not_relevant', date: '2026-01-01', times: 2 })))).toBeNull());
  it('while the history is not read, nothing is offered: a put-aside idea must not slip through', () => expect(ideaLine(ENTRIES.independent, 'tips', { coachId: 'c1', date: '2026-12-24', history: null })).toBeNull());
});

describe('the other places V6 has for such a line (QA-DEF-13415)', () => {
  const OPENS = { students: ['addstudents'], classes: ['b_schedule'], fees: ['addstudents'], inbox: ['page', 'share'], feedback: ['classes', 'plan', 'b_schedule'] } as Record<string, string[]>, days = Array.from({ length: 28 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
  it.each(COACH_TYPE_IDS)('%s: an empty place has its words, and none asks for another door than the button below it', type => {
    for (const [place, doors] of Object.entries(OPENS)) { const own = ENTRIES[type].emptyStates.filter(l => l.place === place && !l.tags?.stages), line = emptyLine(ENTRIES[type], place, 0); expect(line?.id).toBe(own[0]?.id); if (line?.goTo) expect(doors, line.id).toContain(line.goTo); }
  });
  it('the coaches V6 draws, the independent one and the one without students, read V6’s words where V6 draws the empty place', () => {
    const says = (place: string, type: CoachTypeId = 'independent') => { const l = emptyLine(ENTRIES[type], place, 0)!; return [l.title, l.text]; };
    for (const type of ['independent', 'new_no_students'] as const) { expect(says('students', type)).toEqual(says('students')); expect(says('inbox', type)).toEqual([t('inbox.none-title'), t('inbox.none')]); } expect(says('feedback')).toEqual([t('feedback.no-class-yet'), t('feedback.no-class-yet-message')]);
    expect(says('students')).toEqual([t('students.picture-your-students-here'), t('students.bring-your-existing-students')]); expect(says('classes')).toEqual([t('b_review.no-classes-yet'), t('classes.your-week-appears-here')]);
  });
  it.each(COACH_TYPE_IDS)('%s: a growth idea stands only under the door it is about', type => {
    const said = days.map(date => doorIdea(ENTRIES[type], { coachId: 'c1', date, history: [] })), lines = ENTRIES[type].growthIdeas; if (type === 'independent' || type === 'invited' || type === 'assistant') return expect(said.every(x => x === null)).toBe(true);
    for (const x of said) { const line = lines.find(l => `${l.title}. ${l.text}` === x!.text)!; expect(x!.door).toBe(['observe', 'sim', 'opps'].includes(line.goTo!) ? line.goTo : 'kit'); }
    expect(doorIdea(ENTRIES[type], { coachId: 'c1', date: days[0], history: null })).toBeNull();
  });
});
