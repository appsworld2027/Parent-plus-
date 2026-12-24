// The 13 coach types (01-PRODUCT-SPEC section 2, 06-CONTENT-LIBRARY section 9): right for that person and stage, and never a step the database refuses them.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COACH_TYPE_IDS, coachTypeErrors, JOURNEY_STAGES, pickCoachLine, type CoachTypeEntry, type CoachTypeId } from '../src/curriculum';
import { ROUTE_NAMES } from '../src/v6/shell/routes';

const DIR = 'src/library/data/coach-types';
const read = (id: CoachTypeId): CoachTypeEntry => JSON.parse(readFileSync(`${DIR}/${id}.en.json`, 'utf8'));
const LISTS = ['nextActions', 'tips', 'growthIdeas', 'emptyStates'] as const;
const lines = (e: CoachTypeEntry) => LISTS.flatMap(l => e[l]);
/** Only the owner may plan classes, add students, confirm a course, see enquiries and use the owner's growth tools; an admin may not mark or message either. */
const OWNER_ONLY = ['b_schedule', 'addstudents', 'cancel', 'roadmap', 'inbox', 'academy', 'opps', 'sim', 'kit', 'page', 'card', 'qr', 'wa', 'brochure', 'creative', 'share'];
const STAFF: Partial<Record<CoachTypeId, string[]>> = { invited: [...OWNER_ONLY, 'fees'], assistant: [...OWNER_ONLY, 'fees'], academy_admin: [...OWNER_ONLY, 'attendance'] };

it('one file for each of the 13 types and no other', () => { expect(existsSync(DIR)).toBe(true); expect(readdirSync(DIR).sort()).toEqual(COACH_TYPE_IDS.map(id => `${id}.en.json`).sort()); });
describe.each(COACH_TYPE_IDS.map(id => [id] as const))('%s', id => {
  const e = existsSync(`${DIR}/${id}.en.json`) ? read(id) : null!;
  it('passes the library’s own check, and has something in every list', () => { expect(e.coachType).toBe(id); expect(coachTypeErrors(e)).toEqual([]); for (const l of LISTS) expect(e[l].length, l).toBeGreaterThanOrEqual(2); });
  it('has a next step made for every stage of the journey', () => {
    for (const stage of JOURNEY_STAGES.slice(1)) { const p = pickCoachLine(e, 'nextActions', { coachId: 'c', date: '2026-12-23', coachType: id, stage }); expect(p.matched, `stage ${stage}`).toContain('stage'); expect(p.widened, `stage ${stage}`).toEqual([]); }
  });
  it('opens real screens only, and none this person is refused', () => { for (const l of lines(e)) if (l.goTo) { expect(ROUTE_NAMES as string[], l.id).toContain(l.goTo); expect(STAFF[id] ?? [], l.id).not.toContain(l.goTo); } });
  it('fits V6’s cards, promises nothing and has no sample value', () => {
    for (const l of lines(e)) { expect(l.title.length, l.title).toBeLessThanOrEqual(44); expect(l.text.length, l.text).toBeLessThanOrEqual(110); expect(`${l.title} ${l.text}`).not.toMatch(/₹|\d{2,}|guarantee|will (grow|earn|double)|—/i); }
  });
});
/** V6's own words for a coach with a course and no students stand in every type that reads them (prototype, SC.today, stage 6). */
const V6_OWN = (JSON.parse(readFileSync('src/library/data/copy/app.en.json', 'utf8')) as Record<string, string>)['today.your-course-is-ready-for-them'];
it('no two types share a next step or a tip: each is written for its own coach', () => {
  const all = COACH_TYPE_IDS.flatMap(id => [...read(id).nextActions, ...read(id).tips].map(l => l.text)).filter(x => x !== V6_OWN); expect(all.filter((x, i) => all.indexOf(x) !== i)).toEqual([]);
});
