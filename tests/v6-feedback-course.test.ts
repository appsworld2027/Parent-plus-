// What Feedback and the student's page offer comes from the course of the class, today's lesson and the child (06-CONTENT-LIBRARY.md section 9; V6-R-27). Over all 27 courses and every age.
import { beforeAll, describe, expect, it } from 'vitest';
import { claimError, gateActivity, loadPackResult, textGuardError, type AgeBand, type ExpertisePack, type PackCode } from '../src/curriculum';
import { createLibrary } from '../src/library';
import type { SessionPlan } from '../src/teaching';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS } from '../src/onboarding/v6Subjects';
import { planOf, type ClassFacts } from '../src/v6/classes/picked';
import { compose, emptyForm, fieldsOf, offersOf } from '../src/v6/students/model';
import { areasOf, forChild, knownSkills, skillsFor, suggestedFor } from '../src/v6/students/taught';
import { SUBJECTS } from '../testing/v6/studentsBackend';
import { COURSE_FILES } from './support/courses';

const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing' }), t = lib.text;
const CODES = Object.keys(COURSE_FILES) as PackCode[], BANDS: (AgeBand | undefined)[] = [undefined, '3-5', '6-8', '9-12', '13+'], YOUNGEST = { '3-5': 3, '6-8': 6, '9-12': 9, '13+': 13 };
let packs: Record<string, ExpertisePack>;
beforeAll(async () => { packs = Object.fromEntries(await Promise.all(CODES.map(async c => [c, await COURSE_FILES[c]!()]))); });
const facts = (course: string, ageBand?: AgeBand, turn = 0): ClassFacts => ({ course, ageBand, week: turn, slot: 0 });
const lesson = (pack: ExpertisePack, f: ClassFacts) => planOf(pack, f, { id: 's', batch_id: 'b', starts_at: '2026-12-23T10:00:00Z', ends_at: '2026-12-23T11:00:00Z' });
const low = (s: string) => s.toLowerCase();
const none = { tapped: [] as string[], said: [] as string[] };

describe('every course, every age', () => {
  it('there are 27', () => expect(CODES).toHaveLength(27));
  it.each(CODES)('%s: words exist, are its own, promise nothing and are safe for the age', code => {
    const pack = packs[code], own = new Set(knownSkills(pack).map(low)), words = new Set((pack.feedbackWords ?? []).flatMap(w => w.words.map(x => low(x.replace(/^Next: /, '')))));
    for (const band of BANDS) for (let turn = 0; turn < 12; turn++) {
      const f = facts(code, band, turn), plan = lesson(pack, f), skills = skillsFor(pack, f, { plan });
      expect(skills.length, `${code} ${band}`).toBeGreaterThanOrEqual(3); expect(skills.length).toBeLessThanOrEqual(5); expect(new Set(skills.map(low)).size).toBe(skills.length);
      for (const s of skills) { expect(own.has(low(s)), `${code}: ${s}`).toBe(true); expect(s[0]).toBe(s[0].toUpperCase()); }
      if (plan) for (const s of plan.observe) expect(skills.map(low), `${code} ${plan.templateId}`).toContain(low(s)); // today's lesson leads
      for (const tapped of skills.map(s => [s])) {
        const s = suggestedFor({ pack, facts: f, plan, lib, tapped, said: [], child: true });
        if (s.next) expect(words.has(low(s.next)), `${code}: ${s.next}`).toBe(true); if (s.milestone) expect(words.has(low(s.milestone))).toBe(true);
        for (const line of [s.topic, s.next ?? '', s.milestone ?? '', s.home].filter(Boolean)) {
          expect(claimError(line), line).toBeNull(); expect(textGuardError(line), line).toBeNull(); expect(line).not.toMatch(/\{|undefined|^Next/);
          if (pack.physical && line !== s.topic /* the lesson it names passed the gate */) expect(gateActivity(code, line, { specialisation: 'all', youngestAge: band ? YOUNGEST[band] : undefined, equipment: pack.basicKit ?? [] }).allowed, `${code} ${band}: ${line}`).toBe(true);
        }
      }
      if (plan) expect(suggestedFor({ pack, facts: f, plan, lib, ...none }).topic, `${code} ${plan.templateId} has a topic`).toMatch(/\S/);
    }
  });
  it.each([...V6_MAIN_SUBJECTS, ...V6_OTHER_SUBJECTS.map(s => s.code)])('%s: its coach sees the words of their own course, or the general ones', async subject => {
    const { pack } = await loadPackResult(subject), own = new Set(knownSkills(pack).map(low)); expect([subject, 'general']).toContain(pack.code);
    for (const s of skillsFor(pack, facts(subject), { plan: null })) expect(own.has(low(s))).toBe(true);
  });
  it('no course word names a person: nothing but the first word has a capital letter, and none is a name of the sample children', () => {
    const kids = SUBJECTS.flatMap(w => w.kids.map(k => k.split(' ')[0].toLowerCase()));
    for (const code of CODES) for (const line of [...knownSkills(packs[code]), ...(packs[code].feedbackWords ?? []).flatMap(w => w.words.map(x => x.replace(/^Next: /, '')))]) {
      expect(line.split(/\s+/).slice(1).filter(w => /^\p{Lu}/u.test(w) && !['Hindi', 'English', 'I'].includes(w.replace(/\W/g, ''))), `${code}: ${line}`).toEqual([]); for (const w of line.toLowerCase().split(/[^\p{L}]+/u)) expect(kids, line).not.toContain(w);
    }
  });
  it('a drawing class never sees football words', () => {
    const only = knownSkills(packs.football).map(low).filter(s => !knownSkills(packs.drawing).map(low).includes(s)); expect(only.length).toBeGreaterThan(5);
    for (const band of BANDS) for (let turn = 0; turn < 12; turn++) { const f = facts('drawing', band, turn); for (const s of skillsFor(packs.drawing, f, { plan: lesson(packs.drawing, f) })) expect(only).not.toContain(low(s)); }
  });
});

describe('the skills to tap', () => {
  const plan = { pack: 'drawing', templateId: 'dr-shapes-characters', observe: ['line control', 'use of shapes', 'confidence'] } as SessionPlan, f = facts('drawing', '6-8');
  it('today’s lesson first, then what the course looks for', () => expect(skillsFor(packs.drawing, f, { plan })).toEqual(['Line control', 'Use of shapes', 'Confidence', 'Colour use', 'Imagination']));
  it('change with the lesson', () => expect(skillsFor(packs.drawing, f, { plan: { ...plan, observe: ['colour use', 'curiosity'] } })).not.toEqual(skillsFor(packs.drawing, f, { plan })));
  it('a plan of another course is not read', () => expect(skillsFor(packs.drawing, f, { plan: { ...plan, pack: 'football', observe: ['ball control'] } })).not.toContain('Ball control'));
  it('for one child: not noted yet comes first, noted longest ago before noted lately, and today’s lesson stays there', () => {
    const noted = [{ skills: ['Line control', 'Imagination'], at: '2026-12-21T10:00:00Z' }, { skills: ['Colour use'], at: '2026-11-01T10:00:00Z' }];
    expect(skillsFor(packs.drawing, f, { plan, noted })).toEqual(['Use of shapes', 'Confidence', 'Focus', 'Colour use', 'Line control']);
  });
  it('what the coach tapped stays on the screen', () => expect(skillsFor(packs.drawing, f, { plan, keep: ['Focus'] })).toContain('Focus'));
  it('change with the child’s age', () => {
    expect(forChild(f, 4).ageBand).toBe('3-5'); expect(forChild(f, null).ageBand).toBe('6-8');
    const at = (b: AgeBand) => areasOf(packs.chess, facts('chess', b)); expect(at('3-5')).not.toContain('Calculation'); expect(at('9-12')).toContain('Calculation');
  });
});

describe('the suggested sentences', () => {
  const f = facts('cricket', '9-12'), plan = { pack: 'cricket', templateId: 'cr-throw-catch', observe: ['catching', 'throwing', 'teamwork'] } as SessionPlan;
  const ask = (o: Partial<Parameters<typeof suggestedFor>[0]> = {}) => suggestedFor({ pack: packs.cricket, facts: f, plan, lib, tapped: [], said: [], ...o });
  it('the topic is what the lesson that was taught looks for, never a fixed sentence (QA-DEF-13600)', () => {
    expect(ask().topic).toBe('Catching and throwing'); expect(ask({ plan: null }).topic).toBe(''); expect(ask({ plan: { ...plan, pack: 'football' } }).topic).toBe('');
    for (const code of CODES) for (const x of packs[code].sessionTemplates) { const s = suggestedFor({ pack: packs[code], facts: facts(code), plan: { pack: code, templateId: x.id, observe: x.observe }, lib, ...none }); const [one, two] = x.observe.map(low); expect([one, `${one} and ${two}`], `${code} ${x.id}`).toContain(low(s.topic)); }
  });
  it.each(CODES)('%s: what a small child does at home, and every movement for a child under 9, names an adult (QA-DEF-13431)', code => {
    const pack = packs[code], alone: string[] = []; let seen = 0;
    for (const band of BANDS) for (const skill of knownSkills(pack)) for (const task of [undefined, ...(pack.homeTasks ?? []).map(x => x.text)]) {
      const home = suggestedFor({ pack, facts: facts(code, band), plan: null, lib, tapped: [skill], said: task ? [`Try at home: ${task}`] : [] }).home; if (!home) continue; seen++;
      const small = !band || band === '3-5' || (pack.physical && band === '6-8'), adult = home.match(/adult|grown-up/gi)?.length ?? 0;
      if (small && !adult) alone.push(`${band}: ${home}`); expect(adult, home).toBeLessThanOrEqual(1); if (!small) expect(home).not.toContain('Do this with');
    }
    // Without a known age a course that begins later is offered its own youngest line, so only courses that start below 9 are asked for it there.
    expect(alone.filter(x => !x.startsWith('undefined') || pack.physical || pack.sessionTemplates.some(l => l.ageBands.includes('3-5'))).slice(0, 5)).toEqual([]); expect(seen).toBeGreaterThan(0);
  });
  it('something to try at home fits the age and the skill, else the field stays empty', () => {
    const line = (id: string, text: string, ageBands: AgeBand[], skills: string[]) => ({ id, text, ageBands, skills }), homeTasks = [line('1', 'Roll a sock ball to a wall.', ['6-8'], ['throwing']), line('2', 'Catch a sock ten times.', ['9-12'], ['catching']), line('3', 'Throw a sock into a box.', ['9-12'], ['throwing']), line('4', 'Catch with eyes on the sock.', ['9-12'], ['catching'])];
    const at = (o: Partial<Parameters<typeof suggestedFor>[0]>) => ask({ pack: { ...packs.cricket, homeTasks } as never, ...o }).home;
    expect(at({ tapped: ['Catching', 'Throwing'] })).toBe('Throw a sock into a box.'); expect(at({ tapped: ['Teamwork'] })).toBe(''); expect(at({})).toBe('Catch a sock ten times.');
    expect(at({ tapped: ['Catching'], said: ['Try at home: Catch a sock ten times.'] })).toBe('Catch with eyes on the sock.'); expect(at({ tapped: ['Throwing'], facts: facts('cricket') })).toBe('Roll a sock ball to a wall. Do this with an adult.'); expect(at({ tapped: ['Catching'], facts: facts('cricket') })).toBe('');
  });
  it('nothing tapped: V6’s own next step', () => expect(offersOf(emptyForm(), ask(), t).next).toBe('Practise catching and throwing'));
  it('the skill tapped last gives the next step', () => {
    expect(ask({ tapped: ['Catching'] }).next).toBe('Call "mine" before the catch'); expect(ask({ tapped: ['Catching', 'Throwing'] }).next).toBe('Point the free hand at the target');
  });
  it('a milestone is only a hint, for one child, and never in the message until the coach writes it (V6-R-27)', () => {
    expect(ask({ tapped: ['Catching'] }).milestone).toBe(''); const s = ask({ tapped: ['Catching'], child: true }); expect(s.milestone).toBe('Watches the ball into the hands');
    const form = { ...emptyForm('k'), skills: ['Catching'] }; expect(fieldsOf(form, s).milestone).toBe(''); expect(compose(form, s, 'Aarav', t)!.text).not.toContain('Watches the ball');
  });
  it('what was said lately is not suggested again at once', () => {
    const said = ['Aarav worked on catching. Milestone: watches the ball into the hands. Next: Call "mine"  before the catch. Try at home: x'];
    const s = ask({ tapped: ['Catching'], said, child: true }); expect(s.next).not.toBe('Call "mine" before the catch'); expect(s.milestone).toBe('Uses both hands');
  });
  it('"Practise …" said last week gives way to a next step of today’s lesson', () => {
    const s = ask({ said: ['The group worked on catching and throwing. Next: Practise catching and throwing.'] }); expect(offersOf(emptyForm(), s, t).next).toBe('Call "mine" before the catch');
  });
  it('the coach’s own topic and words win', () => {
    const s = ask({ tapped: ['Catching'] }); expect(offersOf({ ...emptyForm(), skills: ['Catching'], topic: 'Fielding' }, s, t).next).toBe('Practise fielding'); expect(fieldsOf({ ...emptyForm(), next: 'Rest' }, s).next).toBe('Rest');
  });
});
