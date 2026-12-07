import * as R from './rv.mjs';
const b=await R.launch();
for(const [tag,iso] of [['2359-dec6','2026-12-06T18:29:00Z'],['0001-dec7','2026-12-06T18:31:00Z']]){
 const c=await R.ctx(b); const p=await c.newPage(); await p.clock.install({time:new Date(iso)}); await p.goto(R.BASE,{waitUntil:'networkidle'});
 await p.getByLabel('Email address',{exact:true}).fill(R.em('coach')); await p.getByLabel('Password',{exact:true}).fill(R.PW); await p.getByRole('button',{name:'Sign in',exact:true}).click();
 await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); await p.clock.resume().catch(()=>{}); await p.waitForTimeout(9000);
 const t=await R.text(p,6000); const i=t.indexOf('Needs you'); console.log(tag,'|',t.match(/(Mon|Sun)\w*day, \d+ \w+/)?.[0],'|',t.slice(i,i+80).replace(/\n/g,' | ')); await R.shot(p,'coach-needs-you-X-010','R01-'+tag); await c.close(); }
await b.close();
