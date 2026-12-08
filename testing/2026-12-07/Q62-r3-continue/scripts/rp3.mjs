export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 const run=async(label,{day=true,from='2026-12-19',to,idx})=>{ await page.getByLabel('Starting from').fill(from); await page.getByLabel('Generate up to').fill(to);
  const sat=page.getByRole('button',{name:'Saturday',exact:true}); const on=async()=>(await sat.getAttribute('aria-pressed'))==='true'||(await sat.getAttribute('aria-checked'))==='true'; if(day!==(await on())) await sat.click();
  await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3500); const t=(await L.text(page,12000)).split('\n'); const i=t.findIndex(l=>/Preview dates/.test(l));
  log(label+': '+t.filter(l=>/Choose|between|dates|classes|\d{4}-\d{2}-\d{2}|No |skip|Enter|Pick|least|up to/i.test(l)&&!/Weekly rhythm|Sat, \d|Jump/.test(l)).slice(0,14).join(' | ').slice(0,420)); await H.shots(page,['schedule-changes-X-030'],idx+'-'+label.replace(/\W+/g,'-').slice(0,30)); };
 await run('EMPTY no weekday selected',{day:false,to:'2027-01-02',idx:'01'});
 await run('ONE date (span 0)',{to:'2026-12-19',idx:'02'});
 await run('MAX span 83 days (12 weeks)',{to:'2027-03-12',idx:'03'});
 await run('MAX+1 span 84 days',{to:'2027-03-13',idx:'04'});
}
