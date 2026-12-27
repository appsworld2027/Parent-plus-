// QA-DEF-15000: a photographed list lost every child whose line holds a number, without a word. Fictional names only.
import { expect, it } from 'vitest';
import { namesInList } from '../src/v6/students/photoList';
it('a number in front and an age behind belong to no name', () => {
  expect(namesInList(['1. Meera Test 7', '2. Kabir Rao 8', '3. Anantha Lakshmi Iyer', 'Om Shah, 9', 'Tara Sen (6)', 'Zoya Khan - 10 yrs', '४. रिया पाटील ७'])).toEqual({ names: ['Meera Test', 'Kabir Rao', 'Anantha Lakshmi Iyer', 'Om Shah', 'Tara Sen', 'Zoya Khan', 'रिया पाटील'], leftOut: 0 });
});
it('what is no plain name is never guessed at, and counted, so that the coach hears of it', () => {
  expect(namesInList(['Meera Test 98765 43210', 'Kabir: 8', 'Om 2 Shah', 'rao@example.test', 'Tara Sen'])).toEqual({ names: ['Tara Sen'], leftOut: 4 });
});
it('a heading is no child: not a name, and nothing a coach has to look for', () => {
  expect(namesInList(['Student name Age', 'Names', 'Class 5', 'Batch 2', 'Page 1', '12', '', '26/12/2026', 'Tara Sen'])).toEqual({ names: ['Tara Sen'], leftOut: 0 });
});
it('a list longer than fifty is read to its end', () => {
  const kids = Array.from({ length: 60 }, (_, i) => `Child ${'abcdefghij'[i % 10]}${'klmnop'[Math.floor(i / 10)]}`); expect(namesInList(kids.map((k, i) => `${i + 1}. ${k} 7`))).toEqual({ names: kids, leftOut: 0 });
});
