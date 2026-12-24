// P303, retest of QA-DEF-14402 and 14404: spoken and typed weeks in English, Hinglish and Hindi. Round 2: other sentences, written after the first round, expected classes before their own run.
// right: exactly these classes. said: not all read, but the coach is told and no class is false. unread: nothing was read, and the reader names nothing; the screen has to say so. WRONG: a false class.
// Run with WEEK_SRC=<checkout> to ask another build.
import { writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { expect, test } from 'vitest';
const DATA: [string, string, string[]][] = [
  ['en', 'Beginners Monday 4 pm and Wednesday 5 pm', ['beginners|Mon|16:00', 'beginners|Wed|17:00']],
  ['en', 'Piano on Monday at 3 pm, violin on Tuesday at 4 pm and guitar on Thursday at 6:30 pm', ['piano|Mon|15:00', 'violin|Tue|16:00', 'guitar|Thu|18:30']],
  ['en', 'Tabla Monday 5 pm and Tabla Friday 5 pm', ['tabla|Mon Fri|17:00']],
  ['en', 'My juniors come Monday to Friday at 4 pm and seniors only Saturday at 5 pm', ['juniors|Mon Tue Wed Thu Fri|16:00', 'seniors|Sat|17:00']],
  ['en', 'Karate on weekends at 7 am and cricket on weekdays at 5 pm', ['karate|Sat Sun|07:00', 'cricket|Mon Tue Wed Thu Fri|17:00']],
  ['en', 'Reading and writing Monday 4 pm and maths and science Tuesday 5 pm', ['reading and writing|Mon|16:00', 'maths and science|Tue|17:00']],
  ['en', 'Group A and Group B on Monday at 4 pm', ['group a and group b|Mon|16:00']],
  ['en', 'Beginners at 4 pm and advanced at 5 pm on Monday', ['beginners|Mon|16:00', 'advanced|Mon|17:00']],
  ['en', 'I have dance every day at 6 pm except Sunday', ['dance|Mon Tue Wed Thu Fri Sat|18:00']],
  ['en', 'Vitamin A painting club Friday 4 pm', ['vitamin a painting club|Fri|16:00']],
  ['en', 'Yoga on Monday at 6 am & Zumba on Monday at 7 am', ['yoga|Mon|06:00', 'zumba|Mon|07:00']],
  ['en', 'Football on Sunday at 9 am, also on Sunday at 4 pm', ['football|Sun|09:00', 'football|Sun|16:00']],
  ['en', 'Chess on Tuesday at five pm and carrom on Thursday at half past five in the evening', ['chess|Tue|17:00', 'carrom|Thu|17:30']],
  ['hinglish', 'Main Monday aur Thursday shaam 5 baje drawing sikhati hoon aur Sunday subah 10 baje craft', ['drawing|Mon Thu|17:00', 'craft|Sun|10:00']],
  ['hinglish', 'Mangalwar shaam 6 baje kathak phir Guruwar shaam 7 baje bharatanatyam', ['kathak|Tue|18:00', 'bharatanatyam|Thu|19:00']],
  ['hinglish', 'Budhwar ko chaar baje maths', ['maths|Wed|16:00']],
  ['hinglish', 'Beginners Somvar se Shukravar shaam 4 se 5 baje', ['beginners|Mon Tue Wed Thu Fri|16:00']],
  ['hinglish', 'Itvaar subah saadhe saat baje skating', ['skating|Sun|07:30']],
  ['hindi', 'मंगलवार शाम 6 बजे कथक', ['कथक|Tue|18:00']],
  ['hindi', 'Monday शाम 5 बजे drawing', ['drawing|Mon|17:00']],
  ['hindi', 'शनिवार और रविवार सुबह 8 बजे स्केटिंग', ['स्केटिंग|Sat Sun|08:00']],
];
test('weeks, round 2', async () => {
  const W = await import(/* @vite-ignore */ resolve(process.env.WEEK_SRC ?? '.', 'src/v6/week/week.ts')), out: string[] = []; const n: Record<string, number> = {};
  for (const [lang, say, want] of DATA) { const rows = W.classRows(W.parseWeek(say)).map((c: any) => `${c.name.toLowerCase()}|${c.days.join(' ')}|${c.start}`) as string[], missed = W.notRead(say) as unknown[], ok = [...rows].sort().join() === [...want].sort().join(), told = !ok && missed.length > 0 && rows.every(r => want.includes(r)), v = ok ? 'right' : told ? 'said' : !rows.length ? 'unread' : 'WRONG';
    n[`${lang} ${v}`] = (n[`${lang} ${v}`] ?? 0) + 1; out.push(`${v}\t${lang}\t${say}\n\tgot ${rows.join(' ; ') || 'nothing'}${missed.length ? ` ; told: ${JSON.stringify(missed)}` : ''}${ok ? '' : `\n\twant ${want.join(' ; ')}`}`); }
  writeFileSync(process.env.WEEK_OUT ?? 'week-retest.txt', `${JSON.stringify(n)}\n${out.join('\n')}\n`); expect(out.filter(x => /^(WRONG|unread)/.test(x)).length).toBe(0);
});
