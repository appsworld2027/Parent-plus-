import {open,signin} from './lib.mjs';
for(const [w,h] of [[260,563],[195,422],[390,844]]){
const {p,b}=await open({w,h});await signin(p,'qa-q94-small@example.test');await p.getByText(/Good (morning|afternoon|evening)/).first().waitFor({timeout:45000}).catch(()=>{});await p.waitForTimeout(2000);
const nav=await p.evaluate(()=>[...document.querySelectorAll('[role=button],[role=tab],button,a')].filter(e=>{const r=e.getBoundingClientRect();return r.top>window.innerHeight-110&&r.width>0}).map(e=>({name:e.getAttribute('aria-label')||'',text:(e.innerText||'').trim().slice(0,12),role:e.getAttribute('role'),w:Math.round(e.getBoundingClientRect().width),h:Math.round(e.getBoundingClientRect().height)})));
console.log(w,JSON.stringify(nav));
await p.screenshot({path:`../evidence/NF17-nav-${w}.png`});await b.close();}
