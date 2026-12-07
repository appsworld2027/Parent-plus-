export default async function({page,L,log}){
  const save=async(amt,date,lab)=>{
    await page.getByPlaceholder(/New monthly fee/).fill(String(amt)); await page.getByPlaceholder(/Starts on/).fill(date);
    await page.getByRole('button',{name:'Save new fee',exact:true}).click(); await page.waitForTimeout(2500);
    const conf=page.getByRole('button',{name:/Confirm fee save/}); if(await conf.count()){ await conf.first().click(); await page.waitForTimeout(4000); }
    const t=(await L.lines(page,/Saved|Not saved|cannot|must|already|earlier|refus|future|past|later/i,4000)).join(' / '); log(lab+': '+t); };
  await save(1800,'2027-02-01','S1 future 2027-02-01');
  await L.shot(page,'coach-plus-week-fees-unwell-CP10.5-N','R04-01-after-future-version');
  await save(1700,'2027-01-01','S2 earlier than saved future version 2027-01-01');
  await L.shot(page,'coach-plus-week-fees-unwell-CP10.5-N','R04-02-not-after-current');
  await save(1900,'2027-02-01','S3 duplicate day');
  await L.shot(page,'coach-w3-money-SC-021','R05-01-duplicate-day');
  await save(1500,'2020-01-01','S4 past');
  // term helper
  await page.getByRole('button',{name:'Term',exact:true}).click(); await page.waitForTimeout(800);
  log(JSON.stringify(await page.locator('input').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.placeholder+'|'+e.value))));
  log((await L.text(page,3000)).split('Fee plan helper')[1]?.slice(0,500).replace(/\n/g,' | '));
  await L.shot(page,'coach-plus-week-fees-unwell-X-053','R06-01-term');
}
