// V6-SCR-44, V6-R-38: Expansion opportunities come from the coach's own course and numbers. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { ALL_PACK_CODES, claimError, courseHeld, getPack, loadPack, loadPackResult, type CoachTypeId, type ExpertisePack, type JourneyStage } from '../src/curriculum';
import { copyClaimError } from '../src/possibilities';
import { freePlaces, loadRoom, NOT_KNOWN } from '../src/v6/growth/records';
import { ENTRIES } from '../src/library/coachTypes';
import { stepsFor, tipOf, tipToday, type GrowthFacts } from '../src/v6/growth/ideas';

const NOW = new Date('2026-12-21T04:11:00Z');
const facts = (over: Partial<GrowthFacts> = {}): GrowthFacts => ({ coachId: 'c1', date: '2026-12-21', weekdays: [1, 3, 5], room: NOT_KNOWN, history: [], ...over });
const ids = (pack: ExpertisePack | null, f = facts()) => stepsFor(pack, f).map(s => s.step);
const ideaIn = (pack: ExpertisePack | null, f = facts()) => stepsFor(pack, f).find(s => s.step === 'growth.skills-workshop')?.idea;
const drawing = getPack('drawing'), days = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`), WORKSHOP = 'growth.skills-workshop';

describe('the three steps', () => {
  it('V6’s three, in V6’s order; the workshop is an idea of the coach’s own course and is saved as that idea', () => {
    expect(ids(drawing)).toEqual(['growth.weekend-batch', WORKSHOP, 'growth.trial-session']); const s = stepsFor(drawing, facts());
    expect(drawing.growthIdeas).toContainEqual(expect.objectContaining({ id: s[1].id, title: s[1].idea!.title, text: s[1].idea!.text })); expect([s[0].id, s[2].id]).toEqual(['growth.weekend-batch', 'growth.trial-session']);
  });
  it('a coach who teaches at the weekend is not told to start', () => { for (const day of [0, 6]) expect(ids(drawing, facts({ weekdays: [1, day] }))).toEqual([WORKSHOP, 'growth.trial-session']); });
  it('free places are counted; with every class full no trial is offered; not known says no number', () => {
    const trial = (free?: number) => stepsFor(drawing, facts({ room: { bands: [], free } })).find(s => s.step === 'growth.trial-session');
    expect(trial(4)!.places).toBe(4); expect(trial(0)).toBeUndefined(); expect(trial()!.places).toBeUndefined();
  });
  it('an idea for an age the coach teaches comes before one for another age', () => {
    const seen = (band: '9-12' | '13+') => new Set(days.map(date => ideaIn(drawing, facts({ date, room: { bands: [band] } }))!.title));
    expect(seen('9-12')).not.toContain('Teen design hour'); expect(seen('13+')).toContain('Teen design hour');
  });
  it('an idea about a day the coach already teaches is left out', async () => {
    const english = await loadPack('spoken_english'), seen = (weekdays: number[]) => days.map(date => ideaIn(english, facts({ weekdays, date }))!.title);
    expect(seen([6])).not.toContain('Saturday conversation club'); expect(seen([1])).toContain('Saturday conversation club');
  });
  it('put aside: gone. Saved: comes more often, and the others still come (QA-DEF-14999)', () => {
    const aside = (...all: string[]) => facts({ history: all.map(id => ({ id, state: 'not_relevant', date: '2026-11-01' })) });
    expect(ids(drawing, aside('growth.weekend-batch', 'growth.trial-session'))).toEqual([WORKSHOP]); expect(ideaIn(drawing, aside('dr-grow-1', 'dr-grow-2'))!.title).toBe('Teen design hour');
    expect(stepsFor(drawing, aside('dr-grow-1', 'dr-grow-2', 'dr-grow-3'))[1]).toEqual({ step: WORKSHOP, id: WORKSHOP }); // every idea of the course put aside: V6's own line
    const round = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10)), over = (history: GrowthFacts['history']) => round.map(date => stepsFor(drawing, facts({ date, history }))[1].id), usual = over([]);
    for (const { id } of drawing.growthIdeas!) { const now = over([{ id, state: 'saved', date: '2026-11-01', savedOn: '2026-11-01' }]); expect(now.filter(x => x === id).length, id).toBeGreaterThan(usual.filter(x => x === id).length); expect(new Set(now)).toEqual(new Set(usual)); }
  });
  it('without the course, V6’s own line stands', () => { for (const pack of [null, { ...drawing, growthIdeas: undefined }]) expect(stepsFor(pack, facts())[1]).toEqual({ step: WORKSHOP, id: WORKSHOP }); });
  it('the same facts give the same steps; other days bring other ideas', () => { expect(stepsFor(drawing, facts())).toEqual(stepsFor(drawing, facts())); expect(new Set(days.map(date => ideaIn(drawing, facts({ date }))!.title)).size).toBe(3); });
});
describe('every course', () => {
  it.each(ALL_PACK_CODES)('%s: its own idea on every kind of week, with no claim or number nobody can check', async code => {
    const { pack, fellBack } = await loadPackResult(code); expect(fellBack).toBe(courseHeld(code) ? 'held' : null); expect(pack.code).toBe(courseHeld(code) ? 'general' : code);
    for (const weekdays of [[1, 3, 5], [0, 6], [0, 1, 2, 3, 4, 5, 6]]) for (const date of days) {
      const idea = ideaIn(pack, facts({ weekdays, date })); expect(pack.growthIdeas, `${code} ${weekdays}`).toContainEqual(expect.objectContaining(idea));
      for (const words of [idea!.title, idea!.text]) expect(copyClaimError(words.replace(/(\d) to (\d)/g, '$1-$2'), []), words).toBeNull();
    }
  });
});
describe('the tip of the day for a type of coach (QA-DEF-13415)', () => {
  const f = (date: string, coachType: CoachTypeId = 'home_tutor') => ({ coachId: 'c1', date, stage: 7 as JourneyStage, coachType });
  it('takes turns with the course’s, and only the course’s carries the draft notice', async () => {
    const { pack } = await loadPackResult('football'), said = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'].map(d => tipToday(pack, ENTRIES.home_tutor, f(d))!); expect(said.map(x => x.course)).toEqual([true, false, true, false]);
    const own = ENTRIES.home_tutor.tips.map(x => `${x.title}. ${x.text}`); expect(own).toContain(said[1].text); expect(own).not.toContain(said[0].text);
  });
  it('one that is missing gives way to the other', async () => { const { pack } = await loadPackResult('drawing'); expect(tipToday(null, ENTRIES.home_tutor, f('2026-12-21'))?.course).toBe(false); expect(tipToday(pack, null, f('2026-12-22'))?.course).toBe(true); expect(tipToday(null, null, f('2026-12-21'))).toBeNull(); });
});
describe('the tip of the day', () => {
  type About = { stage: JourneyStage; coachType: CoachTypeId; specialisation?: string };
  const STEADY: About = { stage: 7, coachType: 'independent' }, tip = (pack: ExpertisePack | null, date = '2026-12-21', about: About = STEADY) => tipOf(pack, { coachId: 'c1', date, ...about });
  it.each(ALL_PACK_CODES)('%s: every tip fits the coach’s stage and type, and stays the course’s own', async code => {
    const { pack } = await loadPackResult(code), growing = (x: { tags?: { coachTypes?: string[] } }) => !!x.tags?.coachTypes, words = (x: { title: string; text: string }) => `${x.title}. ${x.text}`;
    for (const [about, fits] of [[STEADY, x => !growing(x) && x.tags!.stages!.includes(7)], [{ stage: 2, coachType: 'new_no_students' }, x => !growing(x) && x.tags!.stages!.includes(2)], [{ stage: 5, coachType: 'part_time' }, x => !growing(x) && x.tags!.stages!.includes(5)], [{ stage: 7, coachType: 'multi_batch' }, x => growing(x) || x.tags!.stages!.includes(7)]] as [About, (x: NonNullable<ExpertisePack['tips']>[number]) => boolean][]) {
      const may = pack.tips!.filter(fits).map(words), got = new Set(days.map(d => tip(pack, d, about)!)); expect(may.length).toBeGreaterThan(0); for (const w of got) { expect(may, `${code} ${about.stage} ${about.coachType}`).toContain(w); expect(claimError(w), w).toBeNull(); } if (may.length > 1) expect(got.size).toBeGreaterThan(1);
    }
  });
  it('a tip for the coach’s specialisation comes first', () => { const tips = drawing.tips!.filter(x => x.tags?.stages?.includes(7)).map((x, i) => (i ? x : { ...x, tags: { ...x.tags, specialisations: ['mandala'] } })); expect(tip({ ...drawing, tips }, '2026-12-21', { ...STEADY, specialisation: 'mandala' })).toContain(tips[0].title); });
  it('no course, no tip', () => { expect(tip(null)).toBeNull(); expect(tip({ ...drawing, tips: [] })).toBeNull(); });
});
describe('free places', () => {
  const b = (id: string, capacity: number | null) => ({ id, name: id, capacity }), kid = (batch_id: string, student_id: string, ends_on: string | null = null) => ({ batch_id, student_id, starts_on: '2026-01-01', ends_on });
  it('places less children less trials that hold one; a child who left frees a place', () => {
    const kids = [kid('a', '1'), kid('a', '2'), kid('a', '3', '2026-12-01')];
    expect(freePlaces([b('a', 8)], kids, [], '2026-12-21', NOW)).toBe(6);
    expect(freePlaces([b('a', 8)], kids, [{ batch_id: 'a', status: 'accepted', hold_expires_at: null, family_reply: 'accepted' }], '2026-12-21', NOW)).toBe(5);
    expect(freePlaces([b('a', 1), b('b', 3)], kids, [], '2026-12-21', NOW)).toBe(3);
  });
  it('a class whose size nobody said leaves the number unknown', () => { expect(freePlaces([b('a', 8), b('b', null)], [], [], '2026-12-21', NOW)).toBeUndefined(); expect(freePlaces([], [], [], '2026-12-21', NOW)).toBeUndefined(); });
  const client = (answers: Record<string, unknown>) => ({ from: (n: string) => { const q: any = new Proxy({}, { get: (_, k) => k === 'then' ? (ok: any) => Promise.resolve(answers[n] ?? { data: [], error: null }).then(ok) : () => q }); return q; } });
  it('reads the classes, children and trials; a failed read knows nothing and invents nothing', async () => {
    const good = { batches: { data: [b('a', 8)], error: null }, enrolments: { data: [kid('a', '1')], error: null }, students: { data: [{ id: '1', age_years: 10, archived_at: null }], error: null } };
    expect(await loadRoom('x', 'Asia/Kolkata', NOW, client(good))).toEqual({ bands: ['9-12'], free: 7 });
    expect(await loadRoom('x', 'Asia/Kolkata', NOW, client({ ...good, trial_requests: { data: null, error: { code: 'x' } } }))).toEqual({ bands: ['9-12'], free: undefined });
    expect(await loadRoom('x', 'Asia/Kolkata', NOW, client({ ...good, batches: { data: null, error: { code: 'x' } } }))).toEqual(NOT_KNOWN); expect(await loadRoom('x', 'Asia/Kolkata', NOW, null)).toEqual(NOT_KNOWN);
  });
});
