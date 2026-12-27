// Q302 seed: four new coaches, by the screens; children by rows; a page published by the coach.
import { test } from '@playwright/test';
import { D, WHO, academy, b, home, log, mail, onboard, phone, remember, settled, sql, words } from './q302-kit';
for (const w of WHO) test(`seed ${w.id}`, async ({ browser }) => {
  const p = await phone(browser); await onboard(p, { email: mail(w), name: w.name, subjects: [w.subject], gender: w.gender, week: 'Mon Wed Fri 4pm Beginners, Mon Wed Fri 5pm Intermediate, Mon Wed Fri 6pm Advanced' });
  await settled(p); const a = academy(w);
  sql(`with s as (insert into students(academy_id,name) select '${a}',x from unnest(array[${w.kids.map(n => `'${n}'`)}]) x returning id) insert into enrolments(academy_id,student_id,batch_id,starts_on) select '${a}',s.id,b.id,current_date-20 from s, batches b where b.academy_id='${a}' and b.name like 'Beginners%'`);
  await home(p); await p.screenshot({ path: `${D}seed-${w.id}.png` }); log('seed', `${w.id} ${a} ${sql(`select count(*) from class_sessions where academy_id='${a}'`)} ${(await words(p)).slice(0, 500)}`); await remember(p, w.id);
});
