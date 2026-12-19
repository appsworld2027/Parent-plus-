import fs from 'node:fs'; import os from 'node:os';
export default async function({browser,page,L,log}){
  const big=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach;
  const c=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN'}); const p=await c.newPage();
  await p.goto(L.BASE,{waitUntil:'domcontentloaded'}); await p.getByLabel('Email address',{exact:true}).fill(big.email); await p.getByLabel('Password',{exact:true}).fill(big.password);
  await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:90000}); await p.waitForTimeout(8000);
  const cdp=await c.newCDPSession(p);
  for(const [name,net] of [['normal',null],['fast3g',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8}]]){
    if(net) await cdp.send('Network.emulateNetworkConditions',net);
    log(`[${name}] load avg ${os.loadavg()[0].toFixed(2)}`);
    await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(1500);
    const t0=Date.now(); await p.getByRole('tab',{name:'Fees',exact:true}).click(); await p.getByRole('button',{name:/Record fee for Fictional Child 001/}).first().waitFor({timeout:90000}); const t1=Date.now()-t0; await p.waitForTimeout(4000);
    const n=await p.getByRole('button',{name:/^Record fee for/}).count(); log(`[${name}] Fees first row after ${t1} ms; Record-fee rows rendered=${n}`);
    const o0=Date.now(); await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.getByText(/children need feedback/).first().waitFor({timeout:90000}); log(`[${name}] Today needs-you card after ${Date.now()-o0} ms`);
    if(net) await L.shot(p,'core-fees-X-031','01-fees-fast3g-500');
  }
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await p.getByRole('tab',{name:'Fees',exact:true}).click(); await p.waitForTimeout(5000); await p.getByRole('button',{name:/^Record fee for Fictional Child 500/}).first().scrollIntoViewIfNeeded().catch(()=>log('500th not found')); await L.shot(p,'core-fees-X-031','02-fees-500th-row'); log('500th row present: '+await p.getByRole('button',{name:/^Record fee for Fictional Child 500/}).count());
  await c.close();
}
