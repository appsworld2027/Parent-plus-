// P385, 29 Dec 2026: a small, unlisted name in a harm line is asked about, on the phone and in the server's rule. Invented names only.
import { expect, it } from 'vitest';
import { kindOf, sortWords, type SortContext } from '../src/v6/review/sort';
import { prepareSort } from '../supabase/functions/_shared/review/sort';

const here = ['Rehan Khan', 'Asha Rao'], ctx: SortContext = { children: here.map(n => ({ id: n, name: n })), everyone: [], activities: [], skills: [], way: 'said' };
const server = (words: string) => prepareSort({ academy: '00000000-0000-4000-8000-000000000001', words, way: 'said', children: here.map(n => ({ id: n, names: [n] })), others: [], activities: [], skills: [] }).check({ lines: [], ideas: [] })!.lines;

it.each([['zubin was crying.', 'zubin'], ['zubin fell and cried.', 'zubin'], ['today zubin was crying.', 'zubin'], ['farhan hit zubin and she cried.', 'farhan'], ['the baby fell and zubin cried.', 'zubin'], ['zubin got hurt.', 'zubin'], ['zubin ro raha tha.', 'zubin'], ['zubin ko chot lagi.', 'zubin'], ['aaj zubin gir gaya.', 'zubin'], ['ज़ुबिन रो रहा था।', 'ज़ुबिन'], ['आज ज़ुबिन गिर गया।', 'ज़ुबिन'], ['ઝુબિન રડતો હતો.', 'ઝુબિન']])('who is it about: %s', (w, said) => {
  const lines = sortWords(w, ctx); expect(lines).toHaveLength(1); expect(lines[0]).toMatchObject({ section: 'student', student: null, unknown: true, on: false, said }); expect(lines[0].safety).not.toBeNull(); expect(kindOf(lines[0])).toBe('ask');
  expect(server(w)[0]).toMatchObject({ section: 'student', student: null, unknown: said });
});
it.each(['Two boys fought.', 'everyone was crying.', 'the baby was crying.', 'someone was crying.', 'a child fell.', 'They were fighting.', 'knees were bleeding.', 'today was bad, two children cried.', 'बच्चे रो रहे थे।', 'सब रो रहे थे।', 'do bachche lad rahe the.', 'બધા રડતા હતા.', 'there was a fight.', 'fighting started again.', 'nobody got hurt.'])('nobody is named: under the class: %s', w => { for (const l of [...sortWords(w, ctx), ...server(w)]) expect([l.section, l.safety !== null]).toEqual(['class', true]); });
it('no question without harm', () => { expect(sortWords('zubin was fast.', ctx)[0].section).toBe('class'); });
