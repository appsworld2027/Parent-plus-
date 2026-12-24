// 06-CONTENT-LIBRARY.md section 9, rule 1: a coach sees their own subject's course or the general one, never another subject's. Fails as soon as any V6 subject is given another subject's content.
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, getPack, ITEM_LISTS, loadPack, loadPackResult, PACK_MANIFESTS, pickItem, resolveCurriculum, type AgeBand, type ExpertisePack, type PackCode } from '../../src/curriculum';
import { COURSE_FILES as PACK_LOADERS } from '../support/courses';
import { feedbackChips } from '../../src/observations/chips';
import { V6_MAIN_SUBJECTS, V6_OTHER_SUBJECTS } from '../../src/onboarding/v6Subjects';
import { ideaFor, planFor } from '../../src/v6/today/teach';

const SUBJECTS = [...V6_MAIN_SUBJECTS, ...V6_OTHER_SUBJECTS.map(s => s.code)] as PackCode[];
const BANDS: (AgeBand | undefined)[] = [undefined, '3-5', '6-8', '9-12', '13+'];
const owners = new Map<string, string>(); let packs: ExpertisePack[];
beforeAll(async () => { packs = await Promise.all(ALL_PACK_CODES.map(c => PACK_LOADERS[c]!())); });
const idsOf = (p: ExpertisePack) => ITEM_LISTS.flatMap(l => (p[l] ?? []).map(x => `${l}/${x.id}`));

describe('every V6 subject', () => {
  it('no item belongs to two courses, so an item always tells whose it is', () => {
    for (const p of packs) for (const id of idsOf(p)) { expect(owners.has(id), `${id} is in ${owners.get(id)} and ${p.code}`).toBe(false); owners.set(id, p.code); }
  });
  it('a course is filed under its own subject and says its own name', () => { ALL_PACK_CODES.forEach((c, i) => { expect(packs[i].code).toBe(c); expect(packs[i].label).toBe(PACK_MANIFESTS[c].label); }); });
  it.each(SUBJECTS)('%s: lesson, idea, month plan and feedback words are its own, or the general ones', async subject => {
    const allowed = ALL_PACK_CODES.includes(subject) && !PACK_MANIFESTS[subject].held ? subject : 'general';
    const r = await loadPackResult(subject), pack = r.pack; expect(pack.code).toBe(allowed); expect((await loadPack(subject)).code).toBe(allowed); expect(getPack(subject).code).toBe(allowed);
    const mine = new Set(idsOf(packs.find(p => p.code === allowed)!));
    for (const ageBand of BANDS) {
      for (const list of ITEM_LISTS) { const item = pickItem(pack, list, { coachId: 'c', date: '2026-12-23', ageBand }).item; if (item) expect(mine.has(`${list}/${item.id}`), `${subject} ${list} ${item.id}`).toBe(true); }
      const month = resolveCurriculum({ discipline: subject, ageBand }); expect(month.pack).toBe(allowed); for (const w of month.sequence) for (const id of w.templateIds) expect(mine.has(`sessionTemplates/${id}`), id).toBe(true);
    }
    expect(feedbackChips(pack)).toEqual(packs.find(p => p.code === allowed)!.observationDimensions);
    // What Today shows.
    const titles = (l: 'sessionTemplates' | 'activities') => packs.find(p => p.code === allowed)![l].map(x => x.title);
    const plan = planFor(subject, { id: 's', batch_id: 'b', starts_at: '2026-12-23T10:00:00Z', ends_at: '2026-12-23T10:45:00Z' }), idea = ideaFor(subject, 'c', '2026-12-23');
    if (subject === 'swimming' && allowed === 'general') expect(JSON.stringify([pack, plan, idea, feedbackChips(pack)])).not.toMatch(/\bpool|\bswim|\bwater\b(?! bottle)|\bfloat/i); // held until a person has read it
    if (plan) expect(titles('sessionTemplates')).toContain(plan.title); if (idea) expect(titles('activities')).toContain(idea);
  });
});
