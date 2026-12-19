import fs from 'node:fs'; import * as H from './h3.mjs'; import {cloneCtx} from './lib2.mjs';
export default async function({browser,L,log,pages}){
  const p=pages.big; const la=()=>fs.readFileSync('/proc/loadavg','utf8').split(' ')[0];
  await p.getByRole('button',{name:'Back'}).click({timeout:1000}).catch(()=>{});
  for(const [tabn,marker] of [['Schedule',/Schedule|classes/i],['Post',/Post update/],['Students',/Students/],['Fees',/Fees|invoice/i],['Today',/Needs you/]]){
    const t0=Date.now(); await p.getByRole('tab',{name:tabn,exact:true}).click(); let ok=false; for(let i=0;i<120;i++){ const t=await H.text(p,3000); if(marker.test(t)&&!/Loading|Checking…/.test(t.slice(0,1500))){ok=true;break;} await p.waitForTimeout(250);} log(`${tabn}: ${Date.now()-t0} ms usable=${ok} load=${la()}`); await H.shot(p,'big',`tab-${tabn}`); }
  // menu
  const t1=Date.now(); await p.getByRole('button',{name:/^Menu/}).first().click(); await p.getByText(/Sign out/).first().waitFor({timeout:20000}); log('Menu opens in '+(Date.now()-t1)+' ms'); await H.shot(p,'big','menu'); 
  await p.keyboard.press('Escape'); 
  // throttled Today on cloned big session
  const {ctx,page:q}=await cloneCtx(browser,p,{}); const cdp=await ctx.newCDPSession(q); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8,uploadThroughput:750e3/8});
  const t2=Date.now(); await q.goto(L.BASE); await q.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:150000}); const a=Date.now()-t2; const n=await H.waitNeeds(q,150000); log(`Fast 3G: Today tab ${a} ms, Needs you ready ${Date.now()-t2} ms: ${n.slice(0,60)} load=${la()}`); await H.shotAt(q,'coach-needs-you-X-012','03-fast3g','Needs you'); await ctx.close();
}
