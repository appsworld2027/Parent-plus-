import {start,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
await tab(p,'Students'); await p.getByText('Ria Test',{exact:true}).first().click(); await p.waitForTimeout(3000);
let t=await body(p); console.log(t.split('· Owner')[1]?.slice(0,2500));
console.log('INPUTS',await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
console.log('BTNS',await p.locator('[role=button],button').evaluateAll(es=>es.map(e=>(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\n/g,' ').slice(0,50)).filter(Boolean).slice(3,60)));
await shot(p,'q45-explore--student-detail',true); await b.close();
