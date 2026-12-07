export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(10000);
  let t=await L.text(page,4000); const i=t.indexOf('My week'); log('MYWEEK: '+t.slice(i,i+700).replace(/\n/g,' | ')); await L.shot(page,'setup','myweek');
  await page.getByRole('button',{name:'I cannot teach today'}).click(); await page.waitForTimeout(6000);
  t=await L.text(page,4500); const j=t.indexOf('I cannot teach'); log('UNWELL: '+t.slice(j,j+1200).replace(/\n/g,' | ')); log(JSON.stringify((await L.buttons(page)).filter(x=>/cancel|confirm|review|reason|date|note|teach|retry/i.test(x)))); await L.shot(page,'coach-plus-week-fees-unwell-X-022','01-unwell-open');
}
