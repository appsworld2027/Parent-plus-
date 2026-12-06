import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const area=async(a='Fee plan helper',n=500)=>{const t=await body(p); const i=t.indexOf(a); return t.slice(i,i+n);};
const ins=async()=>p.locator('input,textarea').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'='+e.value.slice(0,20)));
const btns=async()=>p.locator('[role=button],button').evaluateAll(es=>es.map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\n/g,' ').slice(0,50)).filter(Boolean).slice(3,60));
await tab(p,'Fees'); await p.getByText('Fee plan',{exact:true}).click(); await p.waitForTimeout(2500);
await p.getByLabel(/^Sibling discount/).fill('0');
await p.getByText('Per class',{exact:true}).click(); await p.waitForTimeout(600); await p.getByLabel('Rupees per class').fill('500');
for(const pr of ['<script>window.__q45=1</script>','=1+1','8']){ await p.getByLabel('Classes this month').fill(pr); await p.waitForTimeout(600); await rec(p,'perclass-'+pr.slice(0,6),{a:(await area()).slice(0,350)}); if(pr!=='8') await shot(p,'coach-plus-week-fees-unwell-X-010--refused'); }
await p.getByText('Term',{exact:true}).click(); await p.waitForTimeout(600); await p.getByLabel('Rupees for the whole term').fill('4500');
for(const pr of ['<img src=x onerror="window.__q45=2">',"Robert'); DROP TABLE students;--",'3']){ await p.getByLabel('Months in the term').fill(pr); await p.waitForTimeout(600); await rec(p,'term-'+pr.slice(0,6),{a:(await area()).slice(0,350)}); if(pr==='3') await shot(p,'coach-plus-week-fees-unwell-X-014--ok'); else await shot(p,'coach-plus-week-fees-unwell-X-014--refused'); }
await p.getByText('Back to fees').click(); await p.waitForTimeout(2000);
await p.getByText('Create monthly invoices',{exact:true}).click(); await p.waitForTimeout(3000);
let t=await body(p); console.log('INV',t.split('· Owner')[1]?.split('Thoughtful')[0].slice(0,1500)); console.log(await ins(), await btns());
await shot(p,'core-fees-X-012--create',true);
await b.close();
