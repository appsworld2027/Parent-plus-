// QA-DEF-13464: every lesson and idea, in every course, says who watches and what is needed. "nothing needed" is an answer, blank is not. The database asks the same (course-library-db.test.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_PACK_CODES, courseErrors, PACK_MANIFESTS, type ExpertisePack } from '../../src/curriculum';
import { COURSE_FILES } from '../support/courses';

const NAMED = /\b(coach|adult|supervis\w+|spotter|helper)\b/i;
let packs: ExpertisePack[] = [];
beforeAll(async () => { packs = await Promise.all(ALL_PACK_CODES.map(c => COURSE_FILES[c]!())); });
const broken = (p: ExpertisePack, go: (p: any) => void) => { const q = structuredClone(p); go(q); return courseErrors(q); };

describe('who watches and what is needed', () => {
  it('stands in every lesson and idea there is', () => {
    const bad = packs.flatMap(p => [...p.sessionTemplates.map(t => ({ id: t.id, kit: t.equipment, words: t.stages.flatMap(s => s.steps).join(' '), watched: true })), ...p.activities.map(a => ({ id: a.id, kit: a.equipment, words: [...a.preparation, ...a.steps].join(' '), watched: a.supervised }))]
      .filter(x => !x.watched || !NAMED.test(x.words) || !x.kit.length || x.kit.some(k => !k.trim()) || (x.kit.includes('nothing needed') && x.kit.length > 1)).map(x => x.id));
    expect(bad).toEqual([]);
  });
  it.each(ALL_PACK_CODES.map(c => [c]))('%s is refused when one of the two is taken out', code => {
    const p = packs[ALL_PACK_CODES.indexOf(code)];
    expect(courseErrors(p)).toEqual([]);
    for (const [name, go] of Object.entries<(q: any) => void>({
      'idea: nobody watches': q => { q.activities[0].supervised = false; },
      'idea: the words do not say it': q => { q.activities[0].preparation = ['Play.']; q.activities[0].steps = ['Play.']; },
      'idea: no kit': q => { q.activities[0].equipment = []; },
      'idea: a blank word as kit': q => { q.activities[0].equipment = [' ']; },
      'lesson: the words do not say it': q => { q.sessionTemplates[0].stages.forEach((s: any) => { s.steps = ['Play.']; }); },
      'lesson: no kit': q => { q.sessionTemplates[0].equipment = []; q.sessionTemplates[0].materials = []; },
    })) expect(broken(p, go), `${code}, ${name}`).not.toEqual([]);
  });
  it('is true for a home tutor with one child too: nobody walks from board to board (P331)', () => {
    const said = JSON.stringify(packs.filter(p => !p.physical)); for (const odd of ['walks round and watches', 'from board to board', 'stays with the group', 'every pair of hands']) expect(said.includes(odd), odd).toBe(false);
  });
  it.each([['cr-a-pop-up', 'card', 'scissors', 'glue', 'picture'], ['cr-a-tassel', 'wool', 'card', 'scissors'], ['tu-a-mind-map', 'paper', 'colour pens'], ['ma-a-estimate', 'jar', 'paper'], ['ma-a-measure-hunt', 'string', 'paper'], ['hw-a-sand', 'rava', 'letter card'],
    ['tu-a-question-dice', 'dice', 'question words'], ['tu-a-word-wall', 'sticky notes', 'pencil'], ['cr-a-knots', 'cord', 'pencil box'], ['mu-a-bottle', 'tumblers', 'water', 'spoon'], ['ch-a-best-move', 'chess board', 'demo board']])('%s lists all it needs', (id, ...need) => {
    const kit = packs.flatMap(p => p.activities).find(a => a.id === id)!.equipment.join(', '); for (const n of need) expect(kit, id).toContain(n);
  });
  it('takes "nothing needed" as an answer', () => {
    const p = packs[ALL_PACK_CODES.indexOf('storytelling')]; expect(PACK_MANIFESTS.storytelling.physical).toBe(false);
    expect(broken(p, q => { q.activities[0].equipment = ['nothing needed']; q.sessionTemplates[0].equipment = ['nothing needed']; })).toEqual([]);
  });
});
