import fs from 'node:fs'; import os from 'node:os';
export default async function({browser,ctx,page,L,log}){
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach;
  const c=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN'}); const p=await c.newPage();
  log('load avg '+os.loadavg().map(x=>x.toFixed(2)).join(','));
  await p.goto(L.BASE,{waitUntil:'domcontentloaded'}); await p.getByLabel('Email address',{exact:true}).fill(big.email); await p.getByLabel('Password',{exact:true}).fill(big.password);
  const t0=Date.now(); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:90000}); log('sign-in to Today tab: '+(Date.now()-t0)+' ms');
  await p.waitForTimeout(12000); const t=await L.text(p,3000); const i=t.indexOf('Needs you'); log('BIG Today needs: '+t.slice(i,i+260).replace(/\n/g,' | ')); await L.shot(p,'needs-you-fees-overdue-X-021','01-big-today');
  const t1=Date.now(); await L.openFees(p); await p.getByText(/Fees/).first().waitFor(); await p.waitForTimeout(5000); log('Fees open ms ~'+(Date.now()-t1-5000)); const ft=await L.text(p,5000); log('BIG Fees: '+ft.replace(/\n/g,' | ').slice(0,900)); await L.shot(p,'core-fees-X-040','01-big-fees');
  log('rows visible: '+(ft.match(/Q44|Student|Test/g)||[]).length);
  await p.getByRole('button',{name:'Overdue · all months',exact:true}).click().catch(()=>{}); await p.waitForTimeout(4000); const ot=await L.text(p,5000); log('BIG overdue: '+ot.replace(/\n/g,' | ').slice(0,700)); await L.shot(p,'fees-v3-parity-Q7-009','01-big-overdue-list');
  await c.close();
}
