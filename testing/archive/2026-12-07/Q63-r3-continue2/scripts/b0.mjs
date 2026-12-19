import fs from 'node:fs'; import os from 'node:os';
export default async function({S,L,log,mk}){ const c=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach;
 const o=await mk('big'); const page=o.page; await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByLabel('Email address',{exact:true}).fill(c.email); await page.getByLabel('Password',{exact:true}).fill(c.password);
 await page.getByRole('button',{name:'Sign in',exact:true}).click(); const t0=Date.now(); await L.waitToday(page); log('big signed in '+(Date.now()-t0)+' ms; load avg '+os.loadavg()[0].toFixed(2)); }
