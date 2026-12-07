// S-18 one-minute class rules (pure): 3 suggestions = longest-unnoticed among present/late; absent, excused and unmarked cannot be noticed; names of other children are refused.
// Oracle: 05-scenarios.md S-18; prototype `wrap` (suggest = present or late, oldest "last noticed" first, never noticed first, at most 3). Fictional data.
import { describe, expect, it } from 'vitest';
import { noticeCandidates, validateUpdate } from '../../../../src/classshare/plan';
import type { Marks } from '../../../../src/classes/model';

const TZ = 'Asia/Kolkata', NOW = new Date('2026-12-05T10:00:00.000Z');
const roster = ['Aarav', 'Bela', 'Dev', 'Esha', 'Farid', 'Kiara', 'Ria'].map((n, i) => ({ id: `s${i + 1}`, name: `Fictional ${n}` }));
const id = (n: string) => roster.find(r => r.name === `Fictional ${n}`)!.id;
const names = (m: Marks, last: Record<string, string>) => noticeCandidates(roster, m, new Map(Object.entries(last).map(([k, v]) => [id(k), v])), TZ, NOW).map(r => r.name.replace('Fictional ', ''));
const present = (...n: string[]) => Object.fromEntries(n.map(x => [id(x), 'present'])) as Marks;

describe('S-18 notice candidates', () => {
  it('S-18 U1 the 3 longest-unnoticed present children, never-noticed first: Kiara, then Dev (Oct 1), then Farid (Oct 15)', () => {
    const m = present('Aarav', 'Dev', 'Esha', 'Farid', 'Kiara', 'Ria');
    expect(names(m, { Aarav: '2026-11-10T09:00:00Z', Dev: '2026-10-01T09:00:00Z', Esha: '2026-11-20T09:00:00Z', Farid: '2026-10-15T09:00:00Z', Ria: '2026-11-01T09:00:00Z' })).toEqual(['Kiara', 'Dev', 'Farid']);
  });
  it('S-18 U2 absent, excused and unmarked children can never be offered, even when they are the longest unnoticed', () => {
    const m: Marks = { ...present('Aarav', 'Ria'), [id('Dev')]: 'absent', [id('Farid')]: 'excused' };
    expect(names(m, { Dev: '2020-01-01T00:00:00Z', Farid: '2020-01-02T00:00:00Z', Aarav: '2026-11-10T09:00:00Z', Ria: '2026-11-01T09:00:00Z' })).toEqual(['Ria', 'Aarav']);
  });
  it('S-18 U3 a late child counts as present for noticing', () => {
    expect(names({ [id('Kiara')]: 'late' } as Marks, {})).toEqual(['Kiara']);
  });
  it('S-18 U4 fewer than 3 present: exactly those, no filler; none present: empty', () => {
    expect(names(present('Ria', 'Esha'), { Ria: '2026-11-01T09:00:00Z', Esha: '2026-11-20T09:00:00Z' })).toEqual(['Ria', 'Esha']);
    expect(names({ [id('Ria')]: 'absent' } as Marks, {})).toEqual([]);
  });
  it('S-18 U5 ties are stable: never-noticed children come in name order, and the same input always gives the same answer', () => {
    const m = present('Kiara', 'Aarav', 'Bela', 'Ria');
    const a = names(m, {}), b = names(m, {}); expect(a).toEqual(['Aarav', 'Bela', 'Kiara']); expect(b).toEqual(a);
  });
  it('S-18 U6 the same last-noticed day on two children ties by name', () => {
    expect(names(present('Ria', 'Dev'), { Ria: '2026-11-01T09:00:00Z', Dev: '2026-11-01T09:00:00Z' })).toEqual(['Dev', 'Ria']);
  });
});
describe('S-18 names in text', () => {
  const others = ['Fictional Aarav', 'Fictional Bela'];
  it('S-18 U7 text naming another child is refused, whole words only (Maria is not Ria)', () => {
    expect(validateUpdate('Fictional Aarav needed a little help today', others)).not.toBeNull();
    expect(validateUpdate('Bela joined in', others)).not.toBeNull();
    expect(validateUpdate('Maria brought clay', ['Fictional Ria'])).toBeNull();
  });
  it('S-18 U8 text with no child name is accepted, empty and 501 characters are refused', () => {
    expect(validateUpdate('We made small clay bowls today.', others)).toBeNull();
    expect(validateUpdate('   ', others)).not.toBeNull(); expect(validateUpdate('a'.repeat(501), others)).not.toBeNull(); expect(validateUpdate('a'.repeat(500), others)).toBeNull();
  });
});
