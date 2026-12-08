// coach: Menu > My Week: add own slot, venues (id QA-PC-004)
export default async function({page,L,log,q}){
  const id='QA-PC-004';
  await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000); await page.getByText('My Week',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await L.shot(page,id,'01-my-week-top');
  const d=L.todayIST();
  await page.getByLabel('Date',{exact:true}).fill(d); await page.getByLabel('Start',{exact:true}).fill('20:00'); await page.getByLabel('End',{exact:true}).fill('21:00'); await page.getByLabel('Where or what',{exact:true}).fill('Studio B private lesson (own slot)');
  await page.getByRole('button',{name:'Add to My Week',exact:true}).click(); await page.waitForTimeout(4000);
  let t=await L.text(page,2500); log('after add slot: '+t.split('\n').slice(0,22).join(' | ')); await L.shot(page,id,'02-own-slot-added');
  await page.getByRole('button',{name:'Venues',exact:true}).click(); await page.waitForTimeout(4000);
  await page.getByLabel('Venue',{exact:true}).first().scrollIntoViewIfNeeded(); await L.shot(page,id,'03-venues-open'); log('venues open: '+(await L.text(page,3500)).split('\n').filter(l=>/Venue|Bronze|Clay|Private|rent|Loading/i.test(l)).join(' | '));
  await page.getByLabel('Venue',{exact:true}).first().fill('Community hall, Sector 4 (test)'); await page.getByLabel('Rent or booking note').first().fill('Booked Mondays (test)');
  await page.getByRole('button',{name:'Save venue note'}).first().click(); await page.waitForTimeout(3500);
  log('after save: '+(await L.text(page,3500)).split('\n').filter(l=>/saved|cleared|could not/i.test(l)).join(' | ')); await L.shot(page,id,'04-venue-saved');
}
