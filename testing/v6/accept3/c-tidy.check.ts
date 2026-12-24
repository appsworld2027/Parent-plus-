// P303 tester C, V6-R-27: tidying adds, changes and drops no word; a form left empty says nothing; the voice splitter gives back only what was said and never guesses between two of one name.
import { expect, test } from 'vitest';
import { compose, emptyForm, tidy } from '../../../src/v6/students/model';
import { splitByChild } from '../../../supabase/functions/voice-draft/splitByChild';
import { shipped } from '../../../src/library';
const w = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const SAID = ['  mira held the brush   well  ', 'she was tired\n\n\n\nbut stayed till the end', 'मीरा ने अच्छा गाया', 'ishaan 3 of 5 goals', 'not ready for the splits yet!', 'ஆதி நன்றாக பாடினான்', 'ok'];
test('tidy keeps every word and adds none', () => { for (const s of SAID) { expect(w(tidy(s))).toEqual(w(s)); expect(compose({ ...emptyForm(), mode: 'type', text: s }, { topic: 'Colour mixing', home: 'Paint a leaf', next: 'Shade' }, 'Mira', shipped)!.text).toBe(tidy(s)); } expect(tidy('   ... ')).toBe(''); });
test('control: the comparison sees an added claim', () => { expect(w('Mira held the brush very well.')).not.toEqual(w(SAID[0])); });
test('Quick: only what the fields hold; an emptied field is left out; nothing at all gives no message', () => {
  const none = { topic: '', home: '', next: '' }; expect(compose(emptyForm(), none, null, shipped)).toBeNull();
  const m = compose({ ...emptyForm('x'), skills: ['Holds a pencil'], topic: 'Leaves', next: '', home: '' }, { topic: 'Colour mixing', home: 'Paint a leaf', next: 'Shade', milestone: 'First still life' }, 'Mira', shipped)!.text;
  expect(m).toBe('Mira worked on leaves. Skills we saw: holds a pencil.'); expect(m).not.toMatch(/colour|leaf|shade|still life|confidence|effort/i);
});
const kids = [{ id: '1', name: 'Mira Rao' }, { id: '2', name: 'Mira Sen' }, { id: '3', name: 'Om Das' }, { id: '4', name: 'Zoya Khan' }];
test('voice: every piece is a piece of what was said; unclear names stay open; two children in one sentence go to nobody', () => {
  const said = 'Mira painted a river. Mira Sen mixed greens. Om was quiet today. Zoya helped Om. Everyone cleaned up. It rained.', r = splitByChild(said, kids);
  for (const i of r.items) for (const s of i.text.split(/(?<=\.) /)) expect(said).toContain(s);
  expect(r.items.map(i => [i.studentId, i.text])).toEqual([['2', 'Mira Sen mixed greens.'], ['3', 'Om was quiet today.']]);
  expect(r.unassigned).toBe('Mira painted a river. Zoya helped Om. It rained.'); expect(r.batch).toBe('Everyone cleaned up.');
  expect([...r.items.flatMap(i => w(i.text)), ...w(r.unassigned), ...w(r.batch)].sort()).toEqual(w(said).sort());
});
test('voice, control: with one Mira the same sentence is hers', () => { expect(splitByChild('Mira painted a river.', kids.slice(1)).items[0].studentId).toBe('2'); });
