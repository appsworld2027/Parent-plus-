import {browser,page,B,PW,em,SS,body,signIn,load,save} from './lib.mjs'; import {rec,dump,shot} from './common.mjs'; import {randomUUID as u} from 'node:crypto';
const s=load(); const b=await browser();
const step=async(p,n,f)=>{ try{ await f(); }catch(e){ console.log('STEP FAIL',n,e.message.slice(0,200)); await shot(p,'q45-fail--'+n,true);} };
if(0){
const p=await page(b); await p.goto(B,{waitUntil:'networkidle'});
await step(p,'owner-signup',async()=>{ await p.getByText('Sign up as a Coach',{exact:true}).click(); await p.waitForTimeout(800); await p.locator('input').first().fill(em('ownerx'));
 const pw=p.locator('input[type=password]'); await pw.nth(0).fill(PW); if(await pw.count()>1) await pw.nth(1).fill(PW); await p.getByRole('button',{name:'Create account'}).click(); await p.waitForTimeout(6000);
 await p.getByLabel('Your name').fill('Owner X2 Test'); await p.getByLabel('Academy name').fill('QA45 Academy X2'); await p.getByText('Create my workspace').click(); await p.waitForTimeout(7000);
 await p.getByLabel('Class name',{exact:true}).fill('Chess Basics'); await p.getByLabel('Start time today',{exact:true}).fill('23:20'); await p.getByLabel('Children names').fill('Ria Test\nAarav Test');
 await p.getByText('Create my class').click(); await p.waitForTimeout(6000); await shot(p,'q45-setup2--quickstart'); console.log((await body(p)).slice(0,300)); });
}
if(0){
const q=await page(b); await q.goto(B,{waitUntil:'networkidle'});
await step(q,'parent-signup',async()=>{ await q.getByText('Sign up as a Parent',{exact:true}).click(); await q.waitForTimeout(800); await q.locator('input').first().fill(em('parentp'));
 const pw=q.locator('input[type=password]'); await pw.nth(0).fill(PW); if(await pw.count()>1) await pw.nth(1).fill(PW); await q.getByRole('button',{name:'Create account'}).click(); await q.waitForTimeout(7000);
 await q.getByLabel('Your parent name').fill('Parent P2 Test'); await q.getByLabel('Family name').fill('P2 Test family'); await q.getByText('Create my family workspace').click(); await q.waitForTimeout(5000); await shot(q,'q45-setup2--parent'); });
}
await b.close();
// link via the app's public client
const cX=await signIn(em('ownerx')); const c=await signIn(em('parentp'));
s.academyX=(await cX.from('academies').select('id').maybeSingle()).data.id; const st=(await cX.from('students').select('id,name').eq('academy_id',s.academyX)).data; s.ria=st.find(x=>x.name==='Ria Test').id; s.aarav=st.find(x=>x.name==='Aarav Test').id;
s.famP=(await c.from('parent_families').select('id').maybeSingle()).data.id; s.childP=u();
console.log('child',(await c.from('family_children').insert({id:s.childP,family_id:s.famP,name:'Ria Test',born_on:'2017-05-01',color:'sky'})).error?.message);
const code=await cX.rpc('issue_parent_link_invite',{target_academy:s.academyX,target_student:s.ria,guardian_email:em('parentp')}); console.log('invite',code.error?.message);
console.log('claim',(await c.rpc('claim_parent_link',{invite_code:code.data,target_child:s.childP})).error?.message);
for(const r of (await cX.rpc('get_coach_parent_requests',{target_academy:s.academyX})).data??[]) console.log('approve',(await cX.rpc('review_parent_connection_request',{target_request:r.id,approve:true})).error?.message??'ok');
console.log('conn',(await c.rpc('get_parent_coach_connections')).data?.length); s.run='1745'; save(s);
