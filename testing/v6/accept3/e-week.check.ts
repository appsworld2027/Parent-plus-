// P303, retest of QA-DEF-14402 and 14404: spoken and typed weeks in English, Hinglish and Hindi. Sentences and expected classes written before the repair was read.
// right: exactly these classes. said: not all read, but the coach is told and no class is false. unread: nothing was read, and the reader names nothing; the screen has to say so. WRONG: a false class.
// Run with WEEK_SRC=<checkout> to ask another build.
import { writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { expect, test } from 'vitest';
const DATA: [string, string, string[]][] = [
  // English
  ['en', 'I teach beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am', ['beginners|Mon Wed|16:00', 'advanced|Sat|10:00']],
  ['en', 'Football juniors Tuesday 5pm and seniors Thursday 6pm', ['football juniors|Tue|17:00', 'seniors|Thu|18:00']],
  ['en', 'Kathak on Monday at 6 pm and yoga on Friday at 7 am', ['kathak|Mon|18:00', 'yoga|Fri|07:00']],
  ['en', 'On Tuesday and Thursday at 5 pm I take chess and on Sunday at 11 am I take maths', ['chess|Tue Thu|17:00', 'maths|Sun|11:00']],
  ['en', 'Swimming Monday 7am and Monday 6pm', ['swimming|Mon|07:00', 'swimming|Mon|18:00']],
  ['en', 'Arts and crafts on Monday at 4 pm', ['arts and crafts|Mon|16:00']],
  ['en', 'Song and dance on Friday at 5 pm and storytelling on Saturday at 9 am', ['song and dance|Fri|17:00', 'storytelling|Sat|09:00']],
  ['en', 'Phonics Monday Wednesday Friday 4 to 5 pm and handwriting Tuesday 5 to 6 pm', ['phonics|Mon Wed Fri|16:00', 'handwriting|Tue|17:00']],
  ['en', 'Skating on Sunday at 8 in the morning', ['skating|Sun|08:00']],
  ['en', 'Batch A Monday 4 pm and Batch B Tuesday 4 pm', ['batch a|Mon|16:00', 'batch b|Tue|16:00']],
  ['en', 'Mon 4pm Batch A, Tue 4pm Batch B', ['batch a|Mon|16:00', 'batch b|Tue|16:00']],
  ['en', 'Group A on Wed at 5 pm', ['group a|Wed|17:00']],
  ['en', 'Section A Monday Thursday 3:30 pm then Section B Monday Thursday 4:30 pm', ['section a|Mon Thu|15:30', 'section b|Mon Thu|16:30']],
  ['en', 'Class 5 A Monday 4 pm', ['class 5 a|Mon|16:00']],
  // Hinglish
  ['hinglish', 'Monday ko 5 baje drawing aur Tuesday ko 6 baje painting', ['drawing|Mon|17:00', 'painting|Tue|18:00']],
  ['hinglish', 'Beginners Monday aur Wednesday 4 pm aur advanced Saturday 10 am', ['beginners|Mon Wed|16:00', 'advanced|Sat|10:00']],
  ['hinglish', 'Somvar ko 5 pm yoga aur Shanivar ko 9 am dance', ['yoga|Mon|17:00', 'dance|Sat|09:00']],
  ['hinglish', 'Cricket Ravivar subah 7 baje', ['cricket|Sun|07:00']],
  ['hinglish', 'Batch A Monday 4 pm aur Batch B Friday 5 pm', ['batch a|Mon|16:00', 'batch b|Fri|17:00']],
  // Hindi
  ['hindi', 'सोमवार को 5 बजे ड्रॉइंग और मंगलवार को 6 बजे पेंटिंग', ['ड्रॉइंग|Mon|17:00', 'पेंटिंग|Tue|18:00']],
  ['hindi', 'सोमवार और बुधवार शाम 4 बजे योग और शनिवार सुबह 10 बजे डांस', ['योग|Mon Wed|16:00', 'डांस|Sat|10:00']],
  ['hindi', 'रविवार सुबह 7 बजे क्रिकेट', ['क्रिकेट|Sun|07:00']],
  // Controls that were right before
  ['control', 'Mon Wed Fri 4pm Beginners, Tue Thu 5pm Advanced', ['beginners|Mon Wed Fri|16:00', 'advanced|Tue Thu|17:00']],
  ['control', 'Chess on Monday and Tuesday at 4 pm', ['chess|Mon Tue|16:00']],
];
test('weeks', async () => {
  const W = await import(/* @vite-ignore */ resolve(process.env.WEEK_SRC ?? '.', 'src/v6/week/week.ts')), out: string[] = []; const n: Record<string, number> = {};
  for (const [lang, say, want] of DATA) { const rows = W.classRows(W.parseWeek(say)).map((c: any) => `${c.name.toLowerCase()}|${c.days.join(' ')}|${c.start}`) as string[], missed = W.notRead(say) as unknown[], ok = [...rows].sort().join() === [...want].sort().join(), told = !ok && missed.length > 0 && rows.every(r => want.includes(r)), v = ok ? 'right' : told ? 'said' : !rows.length ? 'unread' : 'WRONG';
    n[`${lang} ${v}`] = (n[`${lang} ${v}`] ?? 0) + 1; out.push(`${v}\t${lang}\t${say}\n\tgot ${rows.join(' ; ') || 'nothing'}${missed.length ? ` ; told: ${JSON.stringify(missed)}` : ''}${ok ? '' : `\n\twant ${want.join(' ; ')}`}`); }
  writeFileSync(process.env.WEEK_OUT ?? 'week-retest.txt', `${JSON.stringify(n)}\n${out.join('\n')}\n`); expect(out.filter(x => /^(WRONG|unread)/.test(x)).length).toBe(0);
});
