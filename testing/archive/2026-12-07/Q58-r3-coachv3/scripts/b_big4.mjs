import fs from 'node:fs'; import * as H from './h3.mjs';
export default async function({log,pages}){ const p=pages.big; const la=()=>fs.readFileSync('/proc/loadavg','utf8').split(' ')[0];
  const timed=async(name,act,re,max=60000)=>{ const t0=Date.now(); await act(); let ok=false; while(Date.now()-t0<max){ const t=await H.text(p,200000); if(re.test(t)){ok=true;break;} await p.waitForTimeout(150);} log(`${name}: ${Date.now()-t0} ms ok=${ok} load=${la()}`); return Date.now()-t0; };
  for(let i=0;i<3;i++){ await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(1500); await timed('Schedule#'+i,()=>p.getByRole('tab',{name:'Schedule',exact:true}).click(),/Weekly rhythm/); }
  for(let i=0;i<2;i++){ await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(1500); await timed('Students#'+i,()=>p.getByRole('tab',{name:'Students',exact:true}).click(),/\d+ children · \d+ batch/); }
  // menu -> Families
  await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(1500);
  await p.getByRole('button',{name:/^Menu/}).first().click(); await p.waitForTimeout(1500);
  await timed('Families screen',()=>p.getByText('Families',{exact:true}).first().click(),/connected|invite|Invite/i);
  await H.shot(p,'coach-w1-families-Q7-010','01-big-families'); log((await H.text(p,1500)).replace(/\n/g,' | '));
}
