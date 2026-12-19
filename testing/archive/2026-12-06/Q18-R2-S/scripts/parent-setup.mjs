import {browser,page,B,PW,em,SS,body,signIn,client,load,save} from './lib.mjs'; import {randomUUID as u} from 'node:crypto';
const s=load(); const cX=await signIn(em('ownerx'));
const a=await cX.from('academies').select('id,name').maybeSingle(); s.academyX=a.data.id;
const st=await cX.from('students').select('id,name').eq('academy_id',s.academyX); console.log(st.error?.message, st.data?.map(x=>x.name));
s.ria=st.data.find(x=>x.name==='Ria Test').id; save(s);
// parent sign-up through the UI
const b=await browser(); const p=await page(b); await p.goto(B,{waitUntil:'networkidle'});
await p.getByText('Sign up as a Parent',{exact:true}).click(); await p.waitForTimeout(800);
await p.locator('input').first().fill(em('parentp')); const pw=p.locator('input[type=password]'); await pw.nth(0).fill(PW); if(await pw.count()>1) await pw.nth(1).fill(PW);
await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(7000); await p.screenshot({path:SS+'q45-setup--parent-after-signup.png'});
console.log((await body(p)).slice(0,800)); console.log('INPUTS',await p.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)));
await b.close();
