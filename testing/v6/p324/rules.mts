// P324: 14985, 14993, 14998. Sentences of the defect table and others nobody tuned to. Run from the repository root: node testing/v6/p324/rules.mts
import { runnerImport } from 'vite';
const { readByRules } = (await runnerImport<any>('./src/v6/week/drafts.ts', { configFile: false, logLevel: 'error' })).module;
const T: [string, string, string][] = [
  ['14985', 'Chess on Monday and Thursday 4 pm at City Club', 'Chess|Mon,Thu|16:00|City Club'],
  ['14985', 'Handwriting Monday, Tuesday, Thursday 3 pm to 5 pm at the community hall', 'Handwriting|Mon,Tue,Thu|15:00|community hall'],
  ['14985', 'Skating on Tuesday, Friday, Sunday at 6 am in the municipal ground', 'Skating|Tue,Fri,Sun|06:00|municipal ground'],
  ['14985', 'Yoga Monday, Wednesday, Friday 7 am at Rose Garden', 'Yoga|Mon,Wed,Fri|07:00|Rose Garden'],
  ['14985', 'Tabla Wed, Sat 5:30 pm in the school hall', 'Tabla|Wed,Sat|17:30|school hall'],
  ['14993', 'Chess Monday 4 pm and Thursday 5 pm at City Club', 'Chess|Mon|16:00|* ; Chess|Thu|17:00|City Club'],
  ['14993', 'Karate Tuesday 6 pm, Saturday 8 am at Lake View Hall', 'Karate|Tue|18:00|* ; Karate|Sat|08:00|Lake View Hall'],
  ['14993', 'Drama on Sunday 10 am and on Wednesday 4 pm at the library', 'Drama|Sun|10:00|* ; Drama|Wed|16:00|library'],
  ['14998', 'Art Monday 4 pm sorry 5 pm', 'Art|Mon|17:00|*'],
  ['14998', 'Football Friday 6 pm, sorry, 7 pm', 'Football|Fri|19:00|*'],
  ['14998', 'Dance on Tuesday at 3 pm no sorry 4 pm', 'Dance|Tue|16:00|*'],
  ['14998', 'Singing Monday 4 pm, I mean Tuesday 5 pm', 'Singing|Tue|17:00|*'],
  ['14998', 'Chess Monday 4 pm at City Club and Thursday 5 pm at City Club', 'Chess|Mon|16:00|City Club ; Chess|Thu|17:00|City Club'],
  ['control', 'City Club Juniors on Monday at 4 pm', 'City Club Juniors|Mon|16:00|*'],
  ['control', 'Art in the Park on Sunday at 9 am', 'Art in the Park|Sun|09:00|*'],
  ['control', 'Beginners Monday 4 pm and Advanced Thursday 5 pm at City Club', 'Beginners|Mon|16:00|* ; Advanced|Thu|17:00|City Club'],
  ['control', 'Drawing Monday 4 pm in the evening', 'Drawing|Mon|16:00|*'],
  ['control', 'Clay Monday 4 pm and Paint Tuesday 4 pm', 'Clay|Mon|16:00|* ; Paint|Tue|16:00|*'],
];
let good = 0;
for (const [id, said, want] of T) {
  const got = readByRules(said).map((d: any) => [d.name, d.days.join(), d.start, d.place]);
  const wants = want.split(' ; ').map(w => w.split('|')), left = [...got];
  const ok = got.length === wants.length && wants.every(w => { const i = left.findIndex(g => w.every((x, k) => x === '*' || String(g[k] ?? '').toLowerCase() === x.toLowerCase())); if (i < 0) return false; left.splice(i, 1); return true; });
  good += Number(ok); console.log(`${ok ? 'ok  ' : 'DIFF'} ${id} | ${said} => ${got.map((g: any) => g.join('|')).join(' ; ')}`);
}
console.log(`${good} of ${T.length}`);
