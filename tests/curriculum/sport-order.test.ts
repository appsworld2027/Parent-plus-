// S2-1 and S2-2 of the sport review (P125, P266 on #823, 24 Dec 2026): a class on wheels learns the kit check, falling and stopping, in that order, before anything else on wheels.
import { beforeAll, describe, expect, it } from 'vitest';
import { FIRST_LESSONS, gateActivity, pickItem, pickLesson, planFits, safeCourse, type AgeBand, type ExpertisePack } from '../../src/curriculum';
import { buildPlan } from '../../src/teaching';
import { COURSE_FILES } from '../support/courses';

let sk: ExpertisePack; beforeAll(async () => { sk = await COURSE_FILES.skating!(); });
const FIRST = ['sk-kit-check', 'sk-fall', 'sk-stop'];
const wheels = (x: { equipment: string[] }) => x.equipment.includes('skates'), lessonOf = (id: string) => sk.sessionTemplates.find(t => t.id === id)!;
const KIT = ['skates', 'helmet', 'knee guards', 'elbow guards', 'wrist guards', 'flat smooth floor'], KITS = { none: [], 'no mats named': KIT, 'thin mats': [...KIT, 'mats'], all: [...KIT, 'thick mats'] };

describe('skating: kit check, falling, stopping, and only then the rest', () => {
  it('no class, of any age, rhythm or kit, gets a lesson or an idea on wheels before it had all three', () => {
    const wrong: string[] = []; let after = 0;
    for (const perWeek of [1, 2, 3]) for (const ageBand of [undefined, '3-5', '6-8', '9-12', '13+'] as (AgeBand | undefined)[]) for (const [name, equipment] of Object.entries(KITS)) { const had: string[] = [];
      for (let n = 0; n < 12 * perWeek; n++) { const s = { coachId: 'c', date: '2026-12-21', ageBand, equipment, taught: had }, at = `${perWeek} a week, ${ageBand}, ${name}`, missing = FIRST.filter(x => !had.includes(x));
        const l = pickLesson(sk, { ...s, week: (Math.floor(n / perWeek) % 4) + 1 }).item, open = FIRST.includes(l?.id ?? '') ? FIRST.slice(0, FIRST.indexOf(l!.id)) : FIRST; if (l && wheels(l) && open.some(x => !had.includes(x))) wrong.push(`${at}: ${l.id}`);
        for (let d = 0; d < 7; d++) { const a = pickItem(sk, 'activities', { ...s, date: new Date(Date.UTC(2026, 11, 21 + n * 7 + d)).toISOString().slice(0, 10) }).item; if (a && wheels(a)) { after++; if (missing.length) wrong.push(`${at}: idea ${a.id}`); } }
        if (l) had.push(l.id); } }
    expect(wrong.slice(0, 12)).toEqual([]); expect(after).toBeGreaterThan(50); // and they do come afterwards
  });
  it('its months keep that order; without mats a class stays in shoes, its month too', () => {
    for (const band of ['6-8', '9-12', '13+'] as const) {
      const c = safeCourse(sk, { ageBand: band, equipment: [...KITS.all, 'cones', 'floor tape'] }); for (const m of c.roadmaps.filter(m => m.weeks.some(w => w.templateIds.map(lessonOf).some(wheels)))) expect([...new Set(m.weeks.flatMap(w => w.templateIds))].filter(id => FIRST.includes(id) || wheels(lessonOf(id))).slice(0, 3), m.id).toEqual(FIRST);
      const shoes = safeCourse(sk, { ageBand: band, equipment: KIT, taught: FIRST }); expect([...shoes.sessionTemplates, ...shoes.activities].filter(wheels)).toEqual([]); expect(shoes.roadmaps.flatMap(m => m.weeks.flatMap(w => w.templateIds)).map(lessonOf).filter(wheels)).toEqual([]); expect(shoes.roadmaps[0].id).toBe('sk-month-3-5');
    }
  });
  it('the list of ideas opens when the three lessons are behind the class; harder ones wait until the coach says the level', () => {
    const ids = (taught: string[], level?: 'intermediate') => safeCourse(sk, { ageBand: '9-12', equipment: KITS.all, taught, level }).activities.filter(wheels).map(a => a.id), HARD = ['sk-a-back-wall', 'sk-a-one-foot', 'sk-a-toe-drag'];
    expect(ids([])).toEqual([]); expect(ids(FIRST.slice(0, 2))).toEqual([]); expect(ids(FIRST)).toContain('sk-a-glide'); const GLIDED = [...FIRST, 'sk-glide'], AFTER = ['sk-a-cone-curve', 'sk-a-lemons']; for (const x of AFTER) expect(ids(FIRST), 'gliding first (QA-DEF-14018)').not.toContain(x);
    expect(ids(GLIDED)).toEqual(expect.arrayContaining(AFTER)); for (const x of HARD) { expect(ids(GLIDED)).not.toContain(x); expect(ids(FIRST, 'intermediate')).not.toContain(x); } expect(ids(GLIDED, 'intermediate')).toEqual(expect.arrayContaining(HARD));
  });
  it('not told what a class had means it had nothing, in the picker itself', () => {
    const s = { coachId: 'c', date: '2026-12-21', ageBand: '9-12' as const, equipment: KITS.all }, had: string[] = [];
    for (let i = 0; i < 4; i++) had.push(pickLesson(sk, { ...s, week: (i % 4) + 1, taught: had }).item!.id); expect(had).toEqual([...FIRST, had[3]]);
    for (let d = 10; d < 30; d++) expect(wheels(pickItem(sk, 'activities', { ...s, date: `2026-12-${d}` }).item!)).toBe(false);
    expect(FIRST_LESSONS.skating.lessons).toEqual(FIRST);
  });
  it('each guard holds by itself: no idea on wheels without thick mats, even for a class said to have had the lessons; the first lessons first, whatever the week', () => {
    for (const [name, equipment] of Object.entries(KITS)) if (name !== 'all') for (let d = 10; d < 30; d++) expect(wheels(pickItem(sk, 'activities', { coachId: 'c', date: `2026-12-${d}`, ageBand: '9-12', equipment, taught: FIRST }).item!), name).toBe(false);
    for (const week of [1, 2, 3, 4]) expect(pickLesson(sk, { coachId: 'c', date: '2026-12-21', ageBand: '6-8', equipment: KITS.all, week }).item!.id).toBe('sk-kit-check');
  });
  it('One-foot moments: never before the coach has said a level above beginner, and then only after gliding (QA-DEF-14018, P297)', () => {
    const s = { ageBand: '9-12' as const, equipment: [...KITS.all, 'floor tape', 'cones'] }, GLIDED = [...FIRST, 'sk-glide', 'sk-turns'], may = (taught: string[], level?: 'beginner' | 'intermediate') => planFits(sk, buildPlan({ pack: { ...sk, physical: false }, minutes: 45, templateId: 'sk-one-foot' }), { ...s, taught, level });
    expect(may(GLIDED)).toBe(false); expect(may(GLIDED, 'beginner')).toBe(false); expect(may(FIRST, 'intermediate')).toBe(false); expect(may(GLIDED, 'intermediate')).toBe(true);
    const had: string[] = []; for (let n = 0; n < 60; n++) had.push(pickLesson(sk, { coachId: 'c', date: '2026-12-21', ...s, week: (Math.floor(n / 5) % 4) + 1, taught: had }).item!.id); expect(had).toContain('sk-glide'); expect(had).not.toContain('sk-one-foot');
  });
  it('kicking to a pad waits for a kicking lesson into the air (P297)', async () => {
    const m = await COURSE_FILES.martial_arts!(), ids = (taught: string[]) => safeCourse(m, { ageBand: '9-12', equipment: ['mats', 'kick pad'], taught }).activities.map(a => a.id);
    expect(ids(['mr-stance', 'mr-punch-block'])).not.toContain('mr-a-pad'); for (const x of ['mr-kicks', 'mr-knee-chamber']) expect(ids([x]), x).toContain('mr-a-pad');
  });
  it('a saved plan on wheels waits as well', () => { const plan = (id: string) => buildPlan({ pack: { ...sk, physical: false }, minutes: 45, templateId: id }), s = { ageBand: '6-8' as const, equipment: [...KITS.all, 'floor tape'] };
    expect(planFits(sk, plan('sk-glide'), { ...s, taught: FIRST.slice(0, 1) })).toBe(false); expect(planFits(sk, plan('sk-fall'), { ...s, taught: FIRST.slice(0, 1) })).toBe(true); expect(planFits(sk, plan('sk-glide'), { ...s, taught: FIRST })).toBe(true); });
});

describe('smaller findings of the sport review', () => {
  const course = (c: string) => COURSE_FILES[c as 'yoga']!(), text = (x: unknown) => JSON.stringify(x);
  it('breakfalls ask for thick mats by name: a yoga mat is not enough, and thick mats do for every other lesson with mats', async () => {
    const m = await course('martial_arts'), ids = (equipment: string[]) => { const c = safeCourse(m, { ageBand: '9-12', equipment, taught: ['mr-breakfall'] }); return [...c.sessionTemplates, ...c.activities].map(x => x.id); }, FALLS = ['mr-breakfall', 'mr-side-breakfall', 'mr-a-breakfall', 'mr-a-side-slap'];
    for (const thin of ['mats', 'yoga mat']) { for (const id of FALLS) expect(ids([thin]), thin).not.toContain(id); expect(ids([thin])).toContain('mr-kicks'); }
    expect(ids(['thick mats'])).toEqual(expect.arrayContaining([...FALLS, 'mr-kicks'])); expect(safeCourse(m, { ageBand: '9-12', equipment: ['thick mats'], lacks: ['mats'] }).sessionTemplates.map(t => t.id)).not.toContain('mr-breakfall');
  });
  it('ordinary mats give 6 and over a month of punches, kicks and form, not the one made for 3 to 5; thick mats give the months with breakfalls', async () => {
    const m = await course('martial_arts'), first = (ageBand: AgeBand, mats: string) => safeCourse(m, { ageBand, equipment: [mats] }).roadmaps[0].id; for (const a of ['6-8', '9-12', '13+'] as const) expect(first(a, 'mats'), a).toBe('mr-month-air');
    expect(first('6-8', 'thick mats')).toBe('mr-month-1'); expect(first('9-12', 'thick mats')).toBe('mr-month-9-12'); expect(first('3-5', 'mats')).toBe('mr-month-3-5');
  });
  it('gymnastics: a hop waits for mats, and animal walks have frog squats, not jumps', async () => {
    expect(gateActivity('gymnastics', 'Hop to the cone', { youngestAge: 6, equipment: ['cones'] }).allowed).toBe(false); expect(text((await course('gymnastics')).activities.find(a => a.id === 'gy-a-animal'))).toMatch(/slow frog squats/);
  });
  it('yoga: trees are one-leg balances like a tree; nothing hops before mats are named', async () => {
    expect(gateActivity('yoga', 'Stand like two trees', { youngestAge: 9, equipment: [] }).allowed).toBe(false); expect(text((await course('yoga')).sessionTemplates.find(t => t.id === 'yo-animal-poses'))).not.toMatch(/\bhop/i);
  });
  it('every dance lesson has a water break', async () => { for (const t of (await course('dance')).sessionTemplates) expect(text(t.stages), t.id).toMatch(/water break|drink water/i); });
  it('no balloon for children under eight in badminton, and heat stops a skating class', async () => {
    const b = await course('badminton'); expect(text([b.parentQuestions, b.growthIdeas, b.activities.filter(a => a.ageBands.includes('6-8')), b.sessionTemplates.filter(a => a.ageBands.includes('6-8'))])).not.toMatch(/balloon/i);
    for (const x of [...sk.sessionTemplates, ...sk.activities]) expect(text(x), x.id).toMatch(/too hot/);
  });
  it('a saved plan outside sport is judged by its ages too', async () => {
    const d = await course('drawing'), old = d.sessionTemplates.find(t => !t.ageBands.includes('3-5'))!, plan = buildPlan({ pack: d, minutes: 45, templateId: old.id }); expect(planFits(d, plan, { ageBand: '3-5' })).toBe(false); expect(planFits(d, plan, { ageBand: old.ageBands[0] })).toBe(true); expect(planFits(d, plan, {})).toBe(true);
  });
  it('the gymnastics page promises nothing nobody confirmed: no mats, group size or a coach beside every child', async () => {
    const page = (await import('../../src/library/data/copy/themes/gymnastics.en.json')).default; expect(text(page)).not.toMatch(/\bmats?\b|supervis|beside|close by|closely|group size|equipment/i);
    // One line keeps "safe": V6 draws it word for word (coach-plus-v6.html, prog), and only the founder changes what V6 says.
    expect(text(page).match(/[^"]*\bsafe[^"]*/gi)).toEqual(['A safe, structured gymnastics programme that builds strength, balance and courage.']);
  });
});
