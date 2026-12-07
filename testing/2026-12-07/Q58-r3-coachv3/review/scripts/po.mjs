import * as R from './rv.mjs';
const b=await R.launch(); const [c,p]=await R.signin(b);
await p.getByRole('tab',{name:'Post',exact:true}).click(); await p.waitForTimeout(3000);
const btn=async()=>p.locator('button,input,textarea,select,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().replace(/\s+/g,' ').slice(0,40)));
console.log(JSON.stringify(await btn()));
await b.close();
