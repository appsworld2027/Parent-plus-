// P336: W4 of P316 and its neighbours, in the app's own reading of the coach's words; and 13450's lines. P330_OUT=<folder> npx vitest run -c testing/v6/p336/week.vitest.mts
import { appendFileSync } from 'node:fs';
import { test, vi } from 'vitest';
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' })); vi.mock('expo-secure-store', () => ({})); vi.mock('expo-audio', () => ({}));
import { classRows, parseWeek } from '../../../src/v6/week/week';
const say = (x: string) => appendFileSync(`${process.env.P330_OUT}/week.txt`, x + '\n');
const read = (t: string) => classRows(parseWeek(t)).map(r => `${r.days.join('+')} ${r.start} ${r.name} @ ${r.place ?? '-'}`).join(' ; ');
/** text, what must stand in the answer, what may not */
const W: [string, string[], string[]][] = [
  ['Beginners Monday 4 pm, Thursday 5 pm at City Club', ['Mon 16:00 Beginners @ City Club', 'Thu 17:00 Beginners @ City Club'], ['My class']],
  ['Little Stars Tuesday 5 pm, Friday 6 pm at Lake View Hall', ['Tue 17:00 Little Stars @ Lake View Hall', 'Fri 18:00 Little Stars @ Lake View Hall'], ['My class']],
  ['Toddlers Mon 10 am, Wed 11 am, Sat 9 am', ['Mon 10:00 Toddlers', 'Wed 11:00 Toddlers', 'Sat 09:00 Toddlers'], ['My class']],
  ['Beginners Monday 4 pm, Seniors Thursday 5 pm at City Club', ['Mon 16:00 Beginners', 'Thu 17:00 Seniors @ City Club'], ['My class', '17:00 Beginners']],
  ['Beginners Monday 4 pm; Advanced Tuesday 6 pm', ['Mon 16:00 Beginners', 'Tue 18:00 Advanced'], ['My class']],
  ['Monday 4 pm, Thursday 5 pm', ['Mon 16:00', 'Thu 17:00'], []],
  ['Drawing Monday 4 pm at Riya home', ['Mon 16:00 Drawing @ Home'], ['Riya']],
  ["Drawing Monday 4 pm at Riya's home", ['Mon 16:00 Drawing @ Home'], ['Riya']],
  ['Drawing Monday 4 pm at Kabir Shah home', ['@ Home'], ['Kabir', 'Shah']],
  ['Drawing Monday 4 pm at riya home', ['@ Home'], ['riya']],
  ['Drawing Monday 4 pm at my home', ['@ my home'], []],
  ['Drawing Monday 4 pm at the old age home', ['old age home'], []],
  ['Drawing Monday 4 pm at Rose Garden', ['@ Rose Garden'], []],
  ['Drawing Monday 4 pm at Sunrise Home School', ['@ Sunrise Home School'], []],
  ['Drawing Monday 4 pm at Tulip House', ['@ Tulip House'], []],
  // 15017 and 15018, for part two: how they stand now
  ["Drawing Monday 4 pm at Riya's home in Kothrud", [], ['Riya']], ['Drawing Monday 4 pm at my student Riya home', [], ['Riya']], ["Drawing Monday 4 pm at student Riya's place", [], ['Riya']], ["Drawing Monday 4 pm at Riya's home near the temple", [], ['Riya']],
  ['Drawing Monday 4 pm at Théa home', [], ['Théa', 'Th']], ["Drawing Monday 4 pm at Zoë's home", [], ['Zoë']], ['Drawing Monday 4 pm at José home', [], ['José']], ['Drawing Monday 4 pm at Café Noël', ['Café Noël'], []], ['Drawing Monday 4 pm at Shivaji Park in Dadar', ['Shivaji Park'], []],
];
test('week', () => { for (const [t, must, not] of W) { const r = read(t); say(`${must.every(m => r.includes(m)) && !not.some(n => r.includes(n)) ? 'ok  ' : 'LOOK'} ${t} -> ${r}`); } });
