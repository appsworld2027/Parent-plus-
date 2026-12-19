import * as H from './hl.mjs';
import {signin,rpc,http,get,load,save,uuid,short} from './lib.mjs';
for(const n of ['coach','parentA','parentB'])await signin(n);
let s=load();const C=s.coach;
const step=async(n,f)=>{const r=await f();console.log(n,r.status,short(r.body,100));return r;};
let r=await rpc('create_academy',{academy_name:'QA-Q84 Academy',owner_name:'QA Q84 Coach'},C.token);console.log('academy',r.status,short(r.body,60));
C.academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);
const b=uuid();await http('/rest/v1/batches',{body:{id:b,academy_id:C.academy,name:'QA Q84 Drawing',room:'Room 1',monthly_fee_paise:100000},token:C.token,headers:{Prefer:'return=minimal'}});C.batch=b;
C.kids={};
for(const [k,nm] of Object.entries({a1:'QA Q84 Ria',a2:'QA Q84 Kabir',b1:'QA Q84 Meera'})){const id=uuid();const x=await rpc('save_student_profile',{target_academy:C.academy,target_student:id,student_name:nm,age_years:9,guardian_name:'QA G',guardian_email:null,guardian_phone:'9000000001',batch_ids:[b],student_level:'unassessed'},C.token);console.log(k,x.status);C.kids[k]=id;}
C.inv={};const em=n=>`qa-q84-${n}@example.test`;
for(const [k,kid,e] of [['a1','a1','parenta'],['a2','a2','parenta'],['b1','b1','parentb']]){const x=await rpc('issue_parent_link_invite',{target_academy:C.academy,target_student:C.kids[kid],guardian_email:em(e)},C.token);console.log('inv',k,x.status);C.inv[k]=x.body;}
save(s);
// parent UI: family + children + connect
const br=await H.launch();
for(const [who,kids] of [['parenta',[['QA Q84 Ria','a1'],['QA Q84 Kabir','a2']]],['parentb',[['QA Q84 Meera','b1']]]]){
 const c=await H.ctx(br);const p=await c.newPage();
 await H.psignin(p,em(who));
 await p.getByLabel('Your parent name',{exact:true}).fill('QA Q84 '+who);await p.getByLabel('Family name',{exact:true}).fill('QA Q84 Family '+who);await p.getByRole('button',{name:'Create my family workspace'}).click();await p.waitForTimeout(5000);
 let first=true;
 for(const [nm,k] of kids){
  await p.getByRole('button',{name:first?'Add my first child':/Add (another )?child/}).first().click();await p.waitForTimeout(1000);await p.getByLabel('Child name').fill(nm);await p.getByRole('button',{name:'Save child'}).click();await p.waitForTimeout(4000);first=false;
  await p.getByRole('button',{name:'Connect a coach'}).first().click();await p.waitForTimeout(1200);await p.getByLabel('Coach invitation code',{exact:true}).fill(C.inv[k]);await p.getByRole('combobox',{name:'Child receiving this feedback'}).selectOption({label:nm});await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(3000);
  await p.getByRole('checkbox',{name:'This is the right coach and child'}).check();await p.getByRole('button',{name:'Request coach approval'}).click();await p.waitForTimeout(4000);
  await p.goto(H.BASE+'/parent');await p.waitForTimeout(3000);
 }
 await c.close();
}
await br.close();
const pn=(await rpc('get_coach_parent_requests',{target_academy:C.academy},C.token)).body;console.log(pn.length,'requests');
for(const q of pn){const x=await rpc('review_parent_connection_request',{target_request:q.id??q.request_id,approve:true},C.token);console.log('approve',x.status);}
