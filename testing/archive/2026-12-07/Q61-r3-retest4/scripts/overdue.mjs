// READ ONLY on the large academy: Today Needs you "fees overdue" -> Fees; then Fees tab directly. Sign-in credentials read here, never printed.
import fs from 'node:fs';
export default async function({browser,L,log}){
  const c=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach;
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); await page.goto(L.BASE+'/',{waitUntil:'networkidle'});
  await page.getByLabel('Email address',{exact:true}).fill(c.email); await page.getByLabel('Password',{exact:true}).fill(c.password); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(page);
  await page.waitForTimeout(8000); const t=await L.text(page,9000); const i=t.indexOf('Needs you'); log('NEEDS YOU: '+t.slice(i,i+700).replace(/\n/g,' | '));
  const item=page.getByText(/fees? overdue/i).first(); log('overdue item count: '+await page.getByText(/fees? overdue/i).count());
  await item.scrollIntoViewIfNeeded(); await L.shot(page,'needs-you-fees-overdue-X-002','01-today-needs-you-overdue');
  await item.click(); await page.waitForTimeout(6000);
  const f=await L.text(page,5000); log('AFTER TAP: '+f.split('\n').slice(0,40).join(' | ')); log('chips: '+JSON.stringify((await L.buttons(page)).filter(b=>/^(✓ )?(All|Overdue|Due|Paid|Voided)/.test(b)))); await L.shot(page,'needs-you-fees-overdue-X-002','02-fees-after-tap');
  await L.shot(page,'core-fees-X-028','01-overdue-filter-via-needs-you');
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(5000);
  log('DIRECT FEES TAB chips: '+JSON.stringify((await L.buttons(page)).filter(b=>/^(✓ )?(All|Overdue|Due|Paid|Voided)/.test(b)))+' text: '+(await L.text(page,2500)).split('\n').slice(0,16).join(' | ')); await L.shot(page,'needs-you-fees-overdue-X-002','03-fees-tab-direct-all');
  await ctx.close();
}
