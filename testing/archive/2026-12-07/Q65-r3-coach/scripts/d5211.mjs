// QA-DEF-5211: one try of Full backup > Export my data on the large academy (read-only). Credentials read from file inside this script only.
import fs from 'node:fs';
export default async function({browser,L,log,q}){
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach; const id='QA-DEF-5211';
  const ctx=await L.newCtx(browser); const page=await ctx.newPage(); await page.goto(L.BASE+'/',{waitUntil:'networkidle'}); await page.getByLabel('Email address',{exact:true}).fill(big.email); await page.getByLabel('Password',{exact:true}).fill(big.password); await page.getByRole('button',{name:'Sign in',exact:true}).click(); await L.waitToday(page);
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000); await page.getByText('Settings and account',{exact:true}).first().click(); await page.waitForTimeout(2500); await page.getByRole('button',{name:'Settings',exact:true}).first().click(); await page.waitForTimeout(2500);
  const ev=[]; page.on('response',r=>{ if(/supabase\.co\/rest/.test(r.url())&&r.status()>=400) ev.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+\/rest\/v1\//,'').slice(0,70)); });
  const t0=Date.now(); const dl=page.waitForEvent('download',{timeout:150000}).catch(()=>null); await page.getByRole('button',{name:'Export my data',exact:true}).click(); const d=await dl; const secs=Math.round((Date.now()-t0)/1000);
  const t=await L.text(page,20000); const msg=(t.match(/[^\n]*(could not|Could not|Export|export)[^\n]*/g)||[]).slice(0,3).join(' ; ');
  log(`export try: download=${!!d} after ${secs} s; message=${msg}; failing requests=${ev.join(' | ')}; load ${(await import('node:os')).loadavg()[0].toFixed(2)}`); await L.shot(page,id,'export-result'); await ctx.close();
}
