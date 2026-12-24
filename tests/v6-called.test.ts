// The name kids and parents use stands on everything parents get; without one it is "Coach" and the first name, as V6 shows (QA-DEF-14401). Fictional data.
import { describe, expect, it } from 'vitest';
import { shipped } from '../src/library';
import { calledFrom, parentName, toParents } from '../src/v6/shell/called';
import { assemble, readExtra } from '../src/v6/parent/page';

describe('what the coach typed under "What kids and parents call you"', () => {
  it('counts when it is not just their first name, which setup fills in for an empty box', () => { expect([['Rohan Sir', 'Rohan Sen'], ['Rohan', 'Rohan Sen'], [' rohan ', 'Rohan Sen'], ['', 'Rohan Sen'], [null, 'Rohan Sen'], ['Rohan Sen', 'Rohan Sen'], ['Ro', 'Rohan']].map(([c, n]) => calledFrom(c, n!))).toEqual(['Rohan Sir', '', '', '', '', '', 'Ro']); });
  it('stands instead of "Coach Rohan", never beside it', () => {
    const sir = { name: 'Rohan', called: 'Rohan Sir' }, plain = { name: 'Rohan' };
    expect([parentName(sir, shipped), parentName(plain, shipped)]).toEqual(['Rohan Sir', 'Coach Rohan']);
    expect([toParents(sir, v => shipped('common.with-coach-name', v)), toParents(plain, v => shipped('common.with-coach-name', v))]).toEqual(['with Rohan Sir', 'with Coach Rohan']);
    expect(toParents(sir, v => `Football coaching with Coach ${v.name}. ${v.name} is here.`)).toBe('Football coaching with Rohan Sir. Rohan Sir is here.');
  });
});
it('a visitor’s page never gets the full name: the server says whether it is the coach’s own answer (202612252300); before that, several words are taken as typed', () => {
  const page = (name: string, own?: boolean) => assemble({ coach_name: '', timings: [], pack: '' } as never, readExtra({ name, ...(own !== undefined && { called: own }) }), { ref: null, address: '', answers: null }).called;
  expect([page('Rohan Sir', true), page('Appu', true), page('Rohan', false), page('Rohan Sen', false)]).toEqual(['Rohan Sir', 'Appu', '', '']);
  expect([page('Rohan Sir'), page('Coach Raj'), page('Rohan')]).toEqual(['Rohan Sir', 'Coach Raj', '']);
});
it('a guest page takes it over from the server, and knows a plain name from a chosen one', () => {
  const page = (coach_name: string, name: string) => assemble({ coach_name, timings: [], pack: '' } as never, { name, subject: '', gender: '', look: {}, classes: [] }, { ref: null, address: '', answers: null }).called;
  expect([page('Rohan Sen', 'Rohan Sir'), page('Rohan Sen', 'Rohan'), page('Rohan Sen', 'Rohan Sen'), page('', 'Rohan')]).toEqual(['Rohan Sir', '', '', '']);
});
