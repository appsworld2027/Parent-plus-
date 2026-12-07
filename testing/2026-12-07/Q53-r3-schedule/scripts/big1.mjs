import fs from 'node:fs'; import os from 'node:os';
export default async function({S,L,log,mk,B}){ const H=await import('./h.mjs?'+Date.now());
 const c=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach;
 log('load avg before: '+os.loadavg()[0].toFixed(2));
 const o=await mk('big'); const page=o.page; const cdp=await o.ctx.newCDPSession(page);
 await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8});
 await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByLabel('Email address',{exact:true}).fill(c.email); await page.getByLabel('Password',{exact:true}).fill(c.password);
 await page.getByRole('button',{name:'Sign in',exact:true}).click(); const t0=Date.now(); await L.waitToday(page); log('sign-in to Today (Fast 3G): '+(Date.now()-t0)+' ms');
 const ev=[]; L.trace(page,ev,/rest\/v1\/class_sessions|rpc\//);
 let t=Date.now(); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.getByText(/Weekly rhythm/).waitFor({timeout:60000}); await page.waitForFunction(()=>!/Loading…/.test(document.body.innerText),null,{timeout:60000}).catch(()=>{}); const tSched=Date.now()-t; log('Schedule usable: '+tSched+' ms');
 const body=await L.text(page,6000); log('schedule text: '+body.split('\n').slice(5,40).join(' | ').slice(0,500));
 await H.shots(page,['schedule-changes-X-019','cancel-reason-X-021','holiday-calendar-X-013'],'01-big-schedule');
 t=Date.now(); await page.getByRole('button',{name:'Holidays'}).click(); await page.getByText('Your holidays').waitFor({timeout:30000}); log('Holidays open: '+(Date.now()-t)+' ms');
 t=Date.now(); await page.getByRole('button',{name:'Repeating schedule'}).click().catch(()=>{}); await page.waitForTimeout(800);
 // students/batches count
 await page.getByRole('tab',{name:'Students',exact:true}).click(); t=Date.now(); await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{}); await page.waitForTimeout(4000);
 const bt=await L.text(page,30000); log('batches visible: '+(bt.match(/Open batch Q44 Big Batch \d+/g)||[]).length+' ; text has "Q44 Big Batch": '+(bt.match(/Q44 Big Batch \d\d/g)||[]).length);
 log('load avg after: '+os.loadavg()[0].toFixed(2)); log(ev.filter(e=>/DONE/.test(e)).map(e=>e.slice(0,100)).slice(0,12).join('\n'));
 log('DONE');
}
