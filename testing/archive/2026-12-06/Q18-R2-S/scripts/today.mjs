import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const ins=async()=>p.locator('input,textarea').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'='+e.value.slice(0,20)));
const area=async(a,n=600)=>{const t=await body(p); const i=t.indexOf(a); return t.slice(i,i+n);};
// My week
await p.getByLabel('Date',{exact:true}).fill('2026-12-09'); await p.getByLabel('Start',{exact:true}).fill('10:00'); await p.getByLabel('End',{exact:true}).fill('11:00');
await p.getByLabel('Where or what').fill(`Home tuition ${ALL}`); await p.getByText('Add to My Week').click(); await p.waitForTimeout(2500);
await rec(p,'myweek',{a:await area('My week',600)}); await shot(p,'coach-plus-week-fees-unwell-X-022--myweek');
// follow-up
await p.getByLabel('Follow-up title').fill(`Call guardian ${ALL}`); await p.getByText('Add follow-up').click(); await p.waitForTimeout(2500);
await rec(p,'followup',{a:await area('Follow-ups',600)});
// unwell
await p.getByText('I cannot teach today').click(); await p.waitForTimeout(2500); console.log('UNWELL',await ins()); console.log(await area('cannot teach',1500));
await shot(p,'coach-plus-week-fees-unwell-X-022--open',true);
await b.close();
