import {start,menu,tab,shot,rec,dump,ALL} from './common.mjs'; import {body} from './lib.mjs';
const {b,p}=await start();
const ins=async()=>console.log('INPUTS',await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
await tab(p,'Schedule'); await p.getByRole('button',{name:/^Attendance for QS/}).first().click(); await p.waitForTimeout(3500);
console.log(await p.getByRole('button',{name:/absent/i}).evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.innerText)).catch(()=>'x'));
await p.getByRole('button',{name:/absent/i}).nth(3).click().catch(async e=>{console.log('role fail'); await p.getByText('absent',{exact:true}).nth(3).click();}); await p.waitForTimeout(1500);
let t=await body(p); console.log(t.slice(t.indexOf('Showing saved'),t.indexOf('Write feedback')).replace(/\n(present|late|absent|excused)/g,'')); await ins();
await shot(p,'attendance-correction-X-006--changed',true);
await b.close();
