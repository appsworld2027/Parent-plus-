import * as H from './h4.mjs';
export default async function({coach:page,L,log,q}){
  await H.toToday(page); await H.waitNeeds(page);
  const title=page.getByLabel('Follow-up title',{exact:true}), due=page.getByLabel('Follow-up due date',{exact:true}), add=page.getByRole('button',{name:'Add follow-up',exact:true});
  const msgs=async()=> (await H.text(page,12000)).split('\n').filter(l=>/follow|Enter|due|date|120|saved|could not|Added/i.test(l)&&!/^Follow-ups$|Private to you|No follow-ups|Add follow-up$/.test(l)).slice(0,5).join(' | ');
  log('due placeholder/value: '+await due.inputValue());
  const id='coach-v3-nav-today-Q7-001';
  await title.fill(''); await due.fill(''); await add.click(); await page.waitForTimeout(1200); log('empty both: '+await msgs()); await H.shotAt(page,id,'01-empty-refused','Add follow-up',{exact:true});
  await title.fill('Call Ria Q58 Test family'); await due.fill('abc'); await add.click(); await page.waitForTimeout(1200); log('bad date abc: '+await msgs()); await H.shotAt(page,id,'02-bad-date','Add follow-up',{exact:true});
  await due.fill('2026-12-01'); await add.click(); await page.waitForTimeout(1500); log('past date 2026-12-01: '+await msgs()); await H.shotAt(page,id,'03-past-date','Add follow-up',{exact:true});
  const id2='coach-v3-nav-today-Q7-002';
  await title.fill('x'.repeat(121)); await due.fill('2026-12-20'); await add.click(); await page.waitForTimeout(1500); log('121 chars: '+await msgs()); await H.shotAt(page,id2,'01-121-refused','Add follow-up',{exact:true});
  await title.fill('y'.repeat(120)); await add.click(); await page.waitForTimeout(2500); log('120 chars: '+await msgs()); await H.shotAt(page,id2,'02-120-accepted','Follow-ups',{exact:true});
  await title.fill('1'); await due.fill('2026-12-21'); await add.click(); await page.waitForTimeout(2500); log('1 char: '+await msgs()); 
  await title.fill('Far date'); await due.fill('2099-12-31'); await add.click(); await page.waitForTimeout(2500); log('2099 date: '+await msgs()); await H.shotAt(page,id2,'03-1char-and-far-date','Follow-ups',{exact:true});
}
