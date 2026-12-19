import fs from 'node:fs'; import * as H from './h3.mjs';
export default async function({browser,L,log,pages}){
  const d=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/big.json','utf8')).coach;
  const ctx=await L.newCtx(browser); const p=await ctx.newPage(); pages.big=p; await p.goto(L.BASE,{waitUntil:'networkidle'});
  await p.getByLabel('Email address',{exact:true}).fill(d.email); await p.getByLabel('Password',{exact:true}).fill(d.password);
  const t0=Date.now(); await p.getByRole('button',{name:'Sign in',exact:true}).click(); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:90000}); const tw=Date.now()-t0;
  const n=await H.waitNeeds(p,60000); log(`big sign-in->Today tab ${tw} ms; Needs you ready after ${Date.now()-t0} ms: ${n.slice(0,90)} | load ${fs.readFileSync('/proc/loadavg','utf8').split(' ')[0]}`);
  await H.shotAt(p,'coach-needs-you-X-012','01-big-needs-you','Needs you');
  await p.getByText(/children need feedback|child needs feedback/).first().click(); await p.waitForTimeout(2500);
  const t=await H.text(p,200000); log('list rows (buttons with Write an update): '+(t.match(/Write an update/g)||[]).length); await H.shot(p,'coach-needs-you-X-012','02-big-list');
}
