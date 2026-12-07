import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const ins=async()=>console.log('INPUTS',await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
await tab(p,'Schedule'); await p.getByRole('button',{name:/^Attendance for QS/}).first().click(); await p.waitForTimeout(3500);
await p.getByText('Correct saved attendance').click(); await p.waitForTimeout(2000);
let t=await body(p); console.log(t.slice(t.indexOf('Correct saved attendance'),t.indexOf('Correct saved attendance')+1200).replace(/\n(present|late|absent|excused)/g,'')); await ins();
console.log('BTNS',await p.locator('[role=button],button').evaluateAll(es=>es.map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\n/g,' ').slice(0,60)).filter(Boolean).slice(3,60)));
await shot(p,'q45-explore--correct',true);
await b.close();
