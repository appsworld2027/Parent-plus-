// q: date, start, end, batch, room, instr
export default async function({S,L,log,q}){ const page=S.coach.page;
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1500);
 const bk=page.getByRole('button',{name:'Back to classes'}); if(await bk.count()) await bk.click();
 await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(800);
 await page.getByLabel('Class batch').selectOption({label:q.get('batch')||'Sunrise Under-10'});
 await page.getByLabel('Start date (YYYY-MM-DD)').fill(q.get('date')); await page.getByLabel('Start time (HH:MM, 24 hour)').fill(q.get('start')); await page.getByLabel('End time (HH:MM, 24 hour)').fill(q.get('end'));
 if(q.get('room')) await page.getByLabel('Class room or location').fill(q.get('room'));
 if(q.get('instr')) await page.getByLabel(/Instructor for this class/).fill(q.get('instr'));
 await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3500);
 log((await L.text(page,3000)).split("\n").slice(5,30).join(" | "));
}
