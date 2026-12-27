// P303 A: sentences a coach would say or paste, read by the one reader behind text, voice and photo. Expected values written by hand.
import { classRows, notRead, parseWeek } from '../../../src/v6/week/week';
const T: [string, string][] = [
  ['Mon Wed Fri 4pm Beginners, Tue Thu 5pm Advanced', 'Beginners: Mon Wed Fri 16:00 + Advanced: Tue Thu 17:00'],
  ['I teach beginners on Monday and Wednesday at 4 pm and advanced on Saturday at 10 am', 'Beginners: Mon Wed 16:00 + Advanced: Sat 10:00'],
  ['Little Readers on Monday and Wednesday at 4 pm, Blenders on Saturday at 10 am', 'Little Readers: Mon Wed 16:00 + Blenders: Sat 10:00'],
  ['Little Readers on Monday and Wednesday at 4 pm and Blenders on Saturday at 10 in the morning', 'Little Readers: Mon Wed 16:00 + Blenders: Sat 10:00'],
  ['Little Readers on Monday and Wednesday at 4 pm, Blenders on Saturday at 10 in the morning', 'Little Readers: Mon Wed 16:00 + Blenders: Sat 10:00'],
  ['Little Readers on Monday and Wednesday at 4 pm. Blenders on Saturday at 10 in the morning.', 'Little Readers: Mon Wed 16:00 + Blenders: Sat 10:00'],
  ['Monday and Wednesday 4 to 5 pm beginners batch, Saturday morning 9 to 10 advanced', 'beginners: Mon Wed 16:00 + advanced: Sat 9:00'],
  ['every Tuesday and Thursday at 5:30 in the evening I have the seniors', 'seniors: Tue Thu 17:30'],
  ['Beginners on Monday, Wednesday and Friday at 4 and seniors on Tuesday and Thursday at 6', 'Beginners: Mon Wed Fri 16:00 + seniors: Tue Thu 18:00'],
  ['On Mondays and Wednesdays at 4 pm I teach the beginners and on Fridays at 6 pm the seniors', 'beginners: Mon Wed 16:00 + seniors: Fri 18:00'],
  ['Mon 4pm Beginners\nMon 5pm Seniors\nTue 4pm Beginners', 'Beginners: Mon Tue 16:00 + Seniors: Mon 17:00'],
  ['Mon to Fri 7am Batch A', 'Batch A: Mon Tue Wed Thu Fri 07:00'],
  ['Mon 4pm Batch A, Tue 4pm Batch B', 'Batch A: Mon 16:00 + Batch B: Tue 16:00'],
  ['Mon 4pm Group 1, Tue 4pm Group 2', 'Group 1: Mon 16:00 + Group 2: Tue 16:00'],
  ['Mon Wed 4pm Beginners and Seniors', 'Beginners and Seniors: Mon Wed 16:00'],
];
for (const [text, want] of T) console.log(`\nSAID ${text}\nWANT ${want}\nREAD ${classRows(parseWeek(text)).map(r => JSON.stringify(r)).join(' + ').replace(/"key":"[^"]*",?/g, '')}\nTOLD ${JSON.stringify(notRead(text))}`);
