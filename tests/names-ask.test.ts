// The two levels of the rule for names: certain is refused, a look-alike is asked (V6-R-26, V6-R-27, QA-DEF-13580 to 13583). Fictional names only.
import { describe, expect, it } from 'vitest';
import { classNameForFamilies, mayNameAChild, namesAChild, namesIn, type ChildName } from '../src/shared/childNames';
import { ASK_CASES } from './names-ask-cases';
import { SCRIPT_CASES } from './names-scripts-cases';
import { CASES, LEFT_CASES } from './child-names-cases';
import { EVERYDAY, EVERYDAY_NAMES, LISTED, MIXED, NEW, TWO } from './names-tester-cases';

const kids = (names: string[]): ChildName[] => names.map(n => (n[0] === '*' ? { name: n.slice(1), left: true } : n));
describe('certain, or asked', () => {
  it.each(ASK_CASES)('"%s" with %j for %j: %j', (text, names, own, found) => { const { word: _, ...r } = namesIn(text, kids(names), own); expect(r).toEqual(found === 'named' ? { certain: true, ask: [] } : { certain: false, ask: found }); });
  it('nothing the rule heard before is let through unasked', () => {
    const silent = [...CASES.map(([t, k, own, yes]) => [t, k as ChildName[], own, yes] as const), ...LEFT_CASES.map(([t, k, yes]) => [t, k.map(name => ({ name, left: true })), null, yes] as const)].filter(([t, k, own, yes]) => yes && !mayNameAChild(t, k, own));
    expect(silent).toEqual([]);
  });
  it('a class name nobody can be asked about: a look-alike counts as a name', () => { expect(['Rohanbhai batch', 'Rohanचा वर्ग', 'यश राज वर्ग'].map(n => classNameForFamilies(n, ['Rohan', 'यशराज']))).toEqual(Array(3).fill('your class')); expect(classNameForFamilies('Weekend batch', ['Rohan'])).toBe('Weekend batch'); });
  it('the page is judged as before: "devotion" with a Dev may stand there, "Rohanने" may not', () => { expect(namesAChild('Skill devotion', ['Dev'])).toBe(false); expect(namesAChild('Rohanने', ['Rohan'])).toBe(true); });
  it('a refusal says which word of the coach’s own text it is', () => { expect(namesIn('सारा सामान बैग में रखें', ['सारा']).word).toBe('सारा'); expect(namesIn('Well done Rohan!', ['Rohan Rao']).word).toBe('Rohan'); expect(namesIn('Rohanने गाया', ['Rohan']).word).toBe('Rohan'); });
});
describe('the list in one script, the message in another: asked, never refused', () => {
  it.each(SCRIPT_CASES)('"%s" with %j for %j: %j', (text, names, own, ask) => { expect(namesIn(text, names, own)).toEqual({ certain: false, ask }); });
  it('100 everyday sentences beside a list typed in English: about one in ten is asked', () => { const names = EVERYDAY_NAMES.English.split(','), all = Object.values(EVERYDAY).flat().map(t => namesIn(t, names)); expect(all.filter(r => r.certain)).toEqual([]); expect(all.filter(r => r.ask.length).length).toBeLessThanOrEqual(12); });
});
describe('while the coach types (P284)', () => {
  const kids = Array.from({ length: 400 }, (_, i) => `${['Rohan', 'Mira', 'Kabir', 'आरव'][i % 4]}${String.fromCharCode(97 + (i % 26))} Sha${String.fromCharCode(97 + (Math.floor(i / 26) % 26))}ma`), text = 'We shaped small bowls and painted them with care today. '.repeat(18);
  it('a new letter in 1,000 letters beside 400 children costs one word, not the whole text', () => { namesIn(text, kids); const took = Array.from({ length: 15 }, (_, i) => { const at = performance.now(); namesIn(`${text}clay${'abcdefghijklmno'.slice(0, i + 1)}`, [...kids]); return performance.now() - at; }).sort((a, b) => a - b); console.log(`one letter: ${took[7].toFixed(1)} ms`); expect(took[7]).toBeLessThan(50); });
  it('what is remembered never outlives the list: a child who is added, renamed or leaves is judged afresh', () => { const ask = (names: ChildName[]) => namesIn('Good devotion, Rohanbhai', names).ask; expect(ask(['Mira'])).toEqual([]); expect(ask(['Mira', 'Dev'])).toEqual(['devotion']); expect(ask(['Mira', 'Rohan'])).toEqual(['Rohanbhai']); expect(ask(['Mira', { name: 'Dev', left: true }])).toEqual([]); expect(ask(['Mira'])).toEqual([]); expect(namesIn('Meeraji ran', ['Mira'], 'Meera').ask).toEqual([]); expect(namesIn('Meeraji ran', ['Mira']).ask).toEqual(['Meeraji']); });
});
describe('the tester’s cases (P280)', () => {
  it.each(Object.entries({ NEW, MIXED, LISTED, TWO }))('%s: none goes unasked', (_, rows) => { expect(rows.filter(([child, text, , own]) => !mayNameAChild(text, own ? [child, own] : [child], own))).toEqual([]); });
  it('100 everyday sentences: refused only for a word that is a child’s name as it stands, and few are asked about', () => {
    const all = Object.entries(EVERYDAY).flatMap(([l, list]) => list.map(t => ({ t, names: EVERYDAY_NAMES[l].split(','), r: namesIn(t, EVERYDAY_NAMES[l].split(',')) }))); expect(all.length).toBe(100);
    expect(all.filter(x => x.r.certain && !x.names.includes(x.r.word!)).map(x => x.t)).toEqual([]); expect(all.filter(x => x.r.ask.length).length).toBeLessThanOrEqual(6);
  });
  it('an English name is asked about beside a child it may be, not beside any child written in Hindi (P266, tenth batch)', () => {
    expect(['Noah', 'Paul', 'Umar', 'Peter', 'Grace'].filter(w => namesIn(`${w} opens the hall`, ['रोहन']).ask.length)).toEqual([]);
    expect(namesIn('John sang well', ['जॉन']).ask).toEqual(['John']);
  });
});
