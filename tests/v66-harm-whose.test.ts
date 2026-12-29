// P378, 29 Dec 2026: harm that names somebody is always asked whose it is, and harm the app did not hear as harm. Invented names only.
import { expect, it } from 'vitest';
import { fromAnswer, kindOf, sortWords, type SortContext } from '../src/v6/review/sort';
import { prepareSort } from '../supabase/functions/_shared/review/sort';

const kid = (name: string) => ({ id: name, name }), here = ['Rehan Khan', 'Asha Rao'], away = ['Aarav Patil', 'Zoya Ali', 'Meera Das'];
const ctx: SortContext = { children: here.map(kid), everyone: away.map(kid), activities: [], skills: [], way: 'said' };
const server = (words: string) => prepareSort({ academy: '00000000-0000-4000-8000-000000000001', words, way: 'said', children: here.map(n => ({ id: n, names: [n] })), others: away, activities: [], skills: [] }).check({ lines: [], ideas: [] })!;

it.each(['Aarav and Zoya were fighting.', 'Aarav hit Zoya.', 'आरव ने ज़ोया को मारा।', 'Zoya ne Aarav ko dhakka diya.', 'Meera pushed Zoya and she cried.', 'Aarav bit Zoya and Meera.', 'Farhan hit Zubin.'])('two children, both of another class: asked, never under the class: %s', w => {
  for (const l of [...sortWords(w, ctx), ...fromAnswer(server(w), w, ctx).lines]) { expect(l.safety, w).not.toBeNull(); expect(l.section).toBe('student'); expect(kindOf(l)).toBe('ask'); expect(l.unknown).toBe(true); expect(l.said).toBeTruthy(); expect(l.on).toBe(false); expect(l.student).toBeNull(); }
});
it('on the page of a child of this class the two others are classmates', () => { for (const l of sortWords('Aarav hit Zoya.', ctx)) { expect(l.whose?.['']).toBeTruthy(); expect(l.whose?.['']).not.toMatch(/Aarav|Zoya/); } });
it('harm with nobody named stays under the class', () => { for (const l of sortWords('Two boys fought.', ctx)) expect([l.section, l.safety]).toEqual(['class', 'harm']); });

