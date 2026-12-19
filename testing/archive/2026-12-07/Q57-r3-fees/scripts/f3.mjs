export default async function({page,L,log}){
  const prop=async()=>{ const x=await L.text(page,3500); const i=x.indexOf('Fee plan helper'); return x.slice(i+16,x.indexOf('Back to fees',i)).replace(/\n/g,' | ').replace(/Monthly \| Per class \| Term \| /,''); };
  await L.openFees(page); await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3500);
  const pc=async(r,n)=>{ await page.getByLabel('Rupees per class').fill(String(r)); await page.getByLabel('Classes this month').fill(String(n)); await page.waitForTimeout(500); return prop(); };
  await page.getByRole('button',{name:'Per class',exact:true}).click(); await page.waitForTimeout(500);
  log('FP-02 200x8: '+await pc(200,8)); await L.shot(page,'coach-plus-week-fees-unwell-FP-02','01-200x8');
  log('FP-02 200x9: '+await pc(200,9)); await L.shot(page,'coach-plus-week-fees-unwell-FP-02','02-200x9');
  log('FP-07 0 classes: '+await pc(200,0)); await L.shot(page,'coach-plus-week-fees-unwell-FP-07','01-zero-classes');
  log('X-053 per class 9 of which 2 cancelled => 7 classes: '+await pc(200,7)); await L.shot(page,'coach-plus-week-fees-unwell-X-053','01-per-class-7');
  await page.getByRole('button',{name:'Term',exact:true}).click(); await page.waitForTimeout(600); log('term controls: '+JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Go back|Menu|Checking.*)$/.test(x)).slice(-8))); log('TERM default: '+await prop()); await L.shot(page,'coach-plus-week-fees-unwell-FP-03','00-term-open');
}
