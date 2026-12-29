// P388, 29 Dec 2026: what another child did because one was away stands on that other child only. Invented names only.
import { expect, it } from 'vitest';
import { sortWords } from '../src/v6/review/sort';
const lines = (w: string) => sortWords(w, { children: ['Rehan Khan', 'Mira Shah'].map(n => ({ id: n, name: n })), everyone: [], activities: [], skills: [], way: 'said' }).map(l => [l.student, l.text]);
it.each([['Rehan was not there so Mira led the line.', 'Not there', 'Led the line'], ['Rehan was absent, so Mira led the line.', 'Absent', 'Led the line'], ['Rehan was away so today Mira led the line.', 'Away', 'Today Mira led the line']])('%s', (w, a, b) => expect(lines(w)).toEqual([['Rehan Khan', a], ['Mira Shah', b]]));
it('"so" inside one child\'s own words cuts nothing', () => expect(lines('Rehan was so happy and Mira was calm.')).toEqual([['Rehan Khan', 'So happy'], ['Mira Shah', 'Calm']]));
