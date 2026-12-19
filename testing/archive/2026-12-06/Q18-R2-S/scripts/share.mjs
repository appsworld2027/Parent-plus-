import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
await tab(p,'Schedule'); await p.getByRole('button',{name:/^Attendance for QS/}).first().click(); await p.waitForTimeout(3500);
const sec=async()=>{const t=await body(p); const i=t.indexOf('One-minute class close'); return t.slice(i,t.indexOf('Reopen saved attendance'));};
await p.getByText('Warm-up',{exact:true}).click(); await p.getByText('New skill',{exact:true}).click();
await p.getByText('Joined in',{exact:true}).first().click(); await p.getByText('Focused well',{exact:true}).nth(1).click();
await p.getByText('Save notes').click(); await p.waitForTimeout(3000); await shot(p,'coach-plus-class-share-SC-049--notes-saved',true);
await rec(p,'share-notes-saved',{sec:(await sec()).slice(0,1500)});
await p.getByText('Draft update',{exact:true}).click(); await p.waitForTimeout(2500);
const draft=await p.getByLabel('Class update text').inputValue(); await shot(p,'coach-plus-class-share-X-032--draft',true);
await rec(p,'share-draft',{draft});
await p.getByText('Preview update').click(); await p.waitForTimeout(2000); await shot(p,'coach-plus-class-share-SC-049--preview',true);
await rec(p,'share-preview-draft',{sec:(await sec()).slice(-1200)});
const out_dis={}; const tries={full:'Great class today with Ria Test.',lower:'well done ria today',first:'Ria did well',probe:ALL,other:'Kabir did well',classword:'QS class did warm-up'};
for(const [k,v] of Object.entries(tries)){ await p.getByLabel('Class update text').fill(v); await p.waitForTimeout(800); const btn=p.getByRole('button',{name:'Preview update'}); const dis=await btn.getAttribute('aria-disabled').catch(()=>'?'); await btn.click({timeout:2000}).catch(()=>{}); await p.waitForTimeout(1500); out_dis[k]=dis;
  await shot(p,`coach-plus-class-share-SC-045--${k}`,true); const s=(await sec()); await rec(p,'share-try-'+k,{disabled:dis,tail:s.slice(s.indexOf('Class update for the group'),s.indexOf('Class update for the group')+700)}); }
console.log('disabled',out_dis); dump('share'); await b.close();
