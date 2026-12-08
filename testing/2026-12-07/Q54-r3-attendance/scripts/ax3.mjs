import {today} from './h.mjs'; import {openSched as openAtt} from './h6.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coach'); const ov=async(l)=>{ const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth})); log(`W ${l}: ${o.sw}/${o.cw} ${o.sw>o.cw+1?'HORIZONTAL SCROLL':'ok'}`); };
 const bk=p.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()) await bk.click(); await today(p); await p.waitForTimeout(3500);
 for(const [w,h] of [[568,320],[844,390],[1024,768]]){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(700); await p.getByText('Attendance alerts').first().scrollIntoViewIfNeeded().catch(()=>{}); await ov('today '+w+'x'+h); await L.shot(p,'attendance-patterns-X-018',`today-alerts-landscape-${w}x${h}`); }
 await p.setViewportSize({width:390,height:844}); await openAtt(p,'22:10');
 for(const [w,h] of [[568,320],[844,390],[1024,768]]){ await p.setViewportSize({width:w,height:h}); await p.waitForTimeout(700); await ov('attendance '+w+'x'+h); await L.shot(p,'signal-attendance-X-021',`attendance-landscape-${w}x${h}`); }
 await p.setViewportSize({width:390,height:844}); }
