import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
await tab(p,'Schedule'); await p.getByRole('button',{name:/^Attendance for QS/}).first().click(); await p.waitForTimeout(3000);
await p.getByText('Mark all present').click(); await p.waitForTimeout(800);
await p.getByText('Save attendance to class').click(); await p.waitForTimeout(4000);
await shot(p,'q45-att--saved',true); let t=await body(p); console.log(t.split('· Owner')[1]?.replace(/\n(present|late|absent|excused)/g,'').slice(0,3000));
console.log('INPUTS',await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
console.log('BTNS',await p.locator('[role=button],button').evaluateAll(es=>es.map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\n/g,' ').slice(0,60)).filter(Boolean).slice(3,80)));
await rec(p,'att-saved'); dump('att'); await b.close();
