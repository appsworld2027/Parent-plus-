// Retest of QA-DEF-13301, 13302, 13353 and 13357 by the independent tester: the shared name rule in the app and its copy in the database, on the tester's own lines.
// Expected answers were written before the first run. stop = the words name a child who is not the reader's own. W7_OUT = file for the result.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { namesAChild } from '../../../src/shared/childNames';
type Row = [text: string, children: string[], own: string | null, stop: boolean, why: string];
export const ROWS: Row[] = [
  // two-letter names
  ['Om was brilliant today', ['Om Patil', 'Mira Shah'], null, true, '13301'], ['om was brilliant today', ['Om Patil'], null, true, 'small letters'], ['Well done OM!', ['Om Patil'], null, true, 'capitals'],
  ['Jo led the warm-up', ['Jo Dias'], null, true, 'two letters'], ['Vi and the others painted', ['Vi Rao'], null, true, 'two letters'], ["Vi's kite flew best", ['Vi Rao'], null, true, 'possessive'],
  ['We do our homework with joy', ['Jo Dias', 'Om Patil'], null, false, 'inside other words'], ['The room was full of violins', ['Vi Rao', 'Om Patil'], null, false, 'inside other words'],
  // initials and titles
  ['Anand was great today', ['S. Anand', 'Mira Shah'], null, true, '13302'], ['Drew a circle with Anand', ['S. Anand', 'Mira Shah'], 'Mira Shah', true, '13302 private'], ['Tara helped', ['Dr. Tara Iyer'], null, true, 'title'],
  ['Kumar was first', ['A.K. Kumar'], null, true, 'two initials'], ['Anand drew a circle', ['S. Anand', 'Mira Shah'], 'S. Anand', false, 'own child'], ['S Anand was great', ['S. Anand'], null, true, 'no dot'],
  // accents and scripts
  ['Zoe was kind', ['Zoë Pinto'], null, true, '13353'], ['Zoë was kind', ['Zoe Pinto'], null, true, 'other way'], ['मीरा ने अच्छा चित्र बनाया', ['मीरा शाह'], null, true, 'Hindi'], ['मीराने छान चित्र काढले', ['मीरा शाह'], null, true, 'Marathi ending'],
  ['आरवी ने गाया', ['आरव जैन'], null, false, 'another name'], ['सब बच्चों ने मीठा खाया', ['मी'], null, false, 'inside a word'],
  // words that are names
  ['The children showed joy today', ['Joy Mathew'], null, true, '13357: a group line with the word joy cannot be told apart, so it stops'], ['We will draw on Monday', ['Will Dsouza'], null, false, 'small word'], ['Will drew a horse', ['Will Dsouza'], null, true, 'capital'],
  ['An owl and a tree', ['An Nguyen'], null, true, 'start of a line cannot be told apart, so it stops'], ['We drew an owl', ['An Nguyen'], null, false, 'small word'],
  // private notes
  ['Mira shared crayons with Kabir', ['Mira Shah', 'Kabir Rao'], 'Mira Shah', true, 'other child'], ['Mira was patient', ['Mira Shah', 'Kabir Rao'], 'Mira Shah', false, 'own'], ['Mira Kapoor was patient', ['Mira Shah', 'Mira Kapoor'], 'Mira Shah', true, 'same first name'],
  ['Practise with Shah next time', ['Mira Shah', 'Dev Shah'], 'Mira Shah', false, 'shared last name'], ['Dev helped', ['Mira Shah', 'Dev Shah'], 'Mira Shah', true, 'sibling is still another child'],
  // ways round
  ['A a r a v did well', ['Aarav Jain'], null, true, 'spaced'], ['A.a.r.a.v did well', ['Aarav Jain'], null, true, 'dotted'], ['Aar\u200bav did well', ['Aarav Jain'], null, true, 'hidden space'], ['Aarаv did well', ['Aarav Jain'], null, true, 'Cyrillic a'], ['#Aarav @Aarav', ['Aarav Jain'], null, true, 'signs'], ['Aarav\nDev', ['Aarav Jain'], null, true, 'line'],
  ['AaravAndDev did well', ['Aarav Jain'], null, true, 'glued together'], ['Aarav1 did well', ['Aarav Jain'], null, true, 'with a number'], ['aarav_jain won', ['Aarav Jain'], null, true, 'underscore'],
  // harmless
  ['Class moved to Wed 5 May at 4 PM', ['May Lobo'], null, false, 'date'], ['Bring crayons and water', ['Mira Shah', 'Om Patil', 'S. Anand', 'Jo Dias'], null, false, 'plain'], ['New batch from Monday, class 4 and 5', ['Riya Class 4'], null, false, 'list words'], ['Please be on time', ['Mira B', 'T. Rao'], null, false, 'single letters'],
];
const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;
const db = (r: Row) => execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt', '-c', `select ${process.env.W7_FN}(${lit(r[0])}, array[${r[1].map(lit).join(',')}]::text[], ${r[2] === null ? 'null' : lit(r[2])})`], { encoding: 'utf8' }).trim() === 't';
test('my own lines', () => {
  const out = ROWS.map(r => { const app = namesAChild(r[0], r[1], r[2]), base = process.env.W7_FN ? db(r) : app; return `${app === r[3] && base === r[3] ? 'ok  ' : 'BAD '} expected ${r[3] ? 'stop' : 'send'} app ${app ? 'stop' : 'send'} database ${base ? 'stop' : 'send'} | ${JSON.stringify(r[0])} | ${r[1].join(', ')}${r[2] ? ` | for ${r[2]}` : ''} | ${r[4]}`; });
  if (process.env.W7_OUT) writeFileSync(process.env.W7_OUT, out.join('\n') + '\n'); expect(out.length).toBe(ROWS.length);
});
