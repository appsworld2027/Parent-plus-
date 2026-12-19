import fs from 'node:fs'; import * as H from './h3.mjs';
export default async function({log,pages}){ const p=pages.big; const la=()=>fs.readFileSync('/proc/loadavg','utf8').split(' ')[0];
  const timed=async(name,act,re,max=60000)=>{ const t0=Date.now(); await act(); let ok=false; while(Date.now()-t0<max){ const t=await H.text(p,200000); if(re.test(t)){ok=true;break;} await p.waitForTimeout(200);} log(`${name}: ${Date.now()-t0} ms ok=${ok} load=${la()}`); };
  await timed('Today (nav)',()=>p.getByRole('tab',{name:'Today',exact:true}).click(),/500 children need feedback/);
  await H.shotAt(p,'coach-needs-you-X-012','04-today-after-nav','Needs you');
  await timed('Students',async()=>{ await p.getByRole('tab',{name:'Students',exact:true}).click(); },/\d+ children · \d+ batch/);
  await H.shot(p,'coach-v3-screens-Q7-006','01-big-students');
  await timed('Schedule',()=>p.getByRole('tab',{name:'Schedule',exact:true}).click(),/Class attendance|YOUR TEACHING SCHEDULE/i);
  await H.shot(p,'coach-v3-schedule-post-Q7-011','01-big-schedule');
  await timed('Post',()=>p.getByRole('tab',{name:'Post',exact:true}).click(),/Post update/);
  await H.shot(p,'coach-v3-post-contract-Q7-011','01-big-post');
  await timed('Fees',()=>p.getByRole('tab',{name:'Fees',exact:true}).click(),/Fees|Invoice|invoice/);
  await H.shot(p,'big','fees');
}
