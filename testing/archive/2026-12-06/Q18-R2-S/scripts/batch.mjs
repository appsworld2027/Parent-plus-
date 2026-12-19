import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const ins=async()=>p.locator('input,textarea').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'='+e.value.slice(0,20)));
const btns=async()=>p.locator('[role=button],button').evaluateAll(es=>es.map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\n/g,' ').slice(0,50)).filter(Boolean).slice(3,60));
await menu(p,'Batches'); let t=await body(p); console.log(t.split('· Owner')[1]?.split('Thoughtful')[0]); console.log(await ins(), await btns());
await tab(p,'Fees'); await p.getByText('Fee plan',{exact:true}).click(); await p.waitForTimeout(2500); t=await body(p); console.log('FEEPLAN',t.split('· Owner')[1]?.split('Thoughtful')[0]); console.log(await ins(), await btns());
await tab(p,'Fees'); await p.getByText('Create monthly invoices',{exact:true}).click(); await p.waitForTimeout(2500); t=await body(p); console.log('INV',t.split('· Owner')[1]?.split('Thoughtful')[0].slice(0,1500)); console.log(await ins(), await btns());
await b.close();
