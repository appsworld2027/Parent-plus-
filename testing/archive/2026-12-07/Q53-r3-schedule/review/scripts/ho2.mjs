export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 for(const d of ['2026-11-29','2000-01-01','2100-12-31','2028-02-29']){
  await page.getByLabel('Holiday date').fill(d); await page.getByLabel('Holiday name').fill('Fictional R3R boundary '+d); await page.getByRole('button',{name:'Add holiday',exact:true}).click(); await page.waitForTimeout(2200);
  log(d+': '+(await L.text(page,6000)).split('\n').filter(l=>new RegExp(d).test(l)||/Holiday (added|saved)|could not|valid/i.test(l)).slice(0,3).join(' | '));
 }
 await H.shots(page,['holiday-calendar-X-004'],'R01-list');
 // holiday cancel 10 Dec
 await page.getByLabel('Holiday date').fill('2026-12-10'); 
 log('markbtn: '+await page.getByRole('button',{name:'Mark this day as a holiday'}).count());
}
