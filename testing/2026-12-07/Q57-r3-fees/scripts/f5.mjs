export default async function({ctx,page,L,log}){
  const seg=async(a,b,n=700)=>{ const t=await L.text(page,5000); const i=t.indexOf(a); return t.slice(i,i+n).replace(/\n/g,' | '); };
  await L.openFees(page); await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3500);
  const save=async(amt,start,tag)=>{ await page.getByLabel('New monthly fee in rupees').fill(amt); await page.getByLabel('Starts on (YYYY-MM-DD)').fill(start); await page.getByRole('button',{name:'Save new fee',exact:true}).click(); await page.waitForTimeout(3000);
     const c=page.getByRole('button',{name:/Confirm/}); if(await c.count()){ log(tag+' confirm dialog: '+(await seg('Confirm',null,300))); await c.first().click().catch(()=>{}); await page.waitForTimeout(3500);} log(tag+': '+await seg('Fee plan versions',null,520)); };
  await save('1800','2027-02-01','H future'); await L.shot(page,'coach-plus-week-fees-unwell-CP10.5-H','01-future-version');
  await save('1900','2026-12-01','N past start'); await L.shot(page,'coach-plus-week-fees-unwell-CP10.5-N','01-past-start');
  await save('1700','2027-01-01','N not-after-current(2027-02-01)'); await L.shot(page,'coach-plus-week-fees-unwell-CP10.5-N','02-not-after-current');
  await save('0','2027-03-01','N zero'); 
  await ctx.setOffline(true); await save('2000','2027-04-01','F offline'); await L.shot(page,'coach-plus-week-fees-unwell-CP10.5-F','01-offline'); await ctx.setOffline(false);
  log('DUE DAY field present: '+((await L.buttons(page)).some(x=>/due day/i.test(x))));
}
