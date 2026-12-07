import fs from 'node:fs'; import * as H from './h5.mjs'; import {cloneCtx} from './lib2.mjs';
export default async function({coach:page,pages,browser,L,log,q}){
  const la=()=>fs.readFileSync('/proc/loadavg','utf8').split(' ')[0];
  // profile save confirm time (own academy)
  await H.toToday(page); await H.menuItem(page,'Profile and verification'); const save=page.getByRole('button',{name:'Save profile',exact:true}); const t0=Date.now(); await save.click(); await page.getByText('Profile saved.',{exact:true}).first().waitFor({timeout:20000}); log(`profile save confirm ${Date.now()-t0} ms load=${la()}`);
  // empty states in own academy
  for(const it of ['Trials','Updates','Staff and roles','Reports']){ await H.toToday(page); await H.menuItem(page,it); await H.shot(page,'coach-v3-menu-toast-Q7-006','empty-'+it.replace(/ /g,'-')); log(it+': '+(await H.text(page,1500)).replace(/\n/g,' | ').slice(60,420)); }
  // big academy: menu time
  const p=pages.big; await p.getByRole('button',{name:'Go back'}).click({timeout:1000}).catch(()=>{}); await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(1500);
  for(const it of ['Families','Batches','Reports','Messages and announcements']){ await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(800); await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(800); const t1=Date.now(); await p.getByText(it,{exact:true}).first().click(); let ok=false; const first=(await H.text(p,100000)).length; for(let i=0;i<150;i++){ const t=await H.text(p,100000); if(!/Loading|Checking/.test(t.slice(0,600))&&t.length>200&&!/^\s*Coach Plus[^]*Menu\s*[^]*Settings and account/.test(t.slice(0,2500))){ok=true;break;} await p.waitForTimeout(100);} log(`big ${it}: first useful ${Date.now()-t1} ms ok=${ok} load=${la()}`); if(it==='Batches') await H.shot(p,'coach-v3-menu-toast-Q7-006','01-big-batches'); }
}
