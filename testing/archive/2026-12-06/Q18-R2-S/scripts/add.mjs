import {start,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const ins=async()=>p.locator('input,textarea').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'='+e.value.slice(0,30)));
await tab(p,'Schedule'); await p.getByText('Add a class',{exact:true}).click(); await p.waitForTimeout(2500);
console.log(await ins()); let t=await body(p); console.log(t.slice(t.indexOf('Batch')-200, t.indexOf('Batch')+600));
await p.getByLabel('Start date (YYYY-MM-DD)').fill('2026-12-08'); await p.getByLabel(/^Start time/).fill('17:00'); await p.getByLabel(/^End time/).fill('18:00');
const e=p.getByLabel(/^End date/); if(await e.count()) await e.fill('2026-12-08');
await p.getByText(/^QS </).last().click().catch(()=>console.log('no batch chip'));
await p.getByText('Save class').click(); await p.waitForTimeout(3500); t=await body(p); console.log(t.split('· Owner')[1]?.slice(0,700));
await rec(p,'add-class'); 
// cancel it
await p.getByRole('button',{name:/^Cancel class QS.*17:00/}).first().click(); await p.waitForTimeout(2500);
console.log('CANCEL', await ins()); t=await body(p); console.log(t.split('· Owner')[1]?.slice(0,1500)); await shot(p,'cancel-reason-X-006--open',true);
await b.close();
