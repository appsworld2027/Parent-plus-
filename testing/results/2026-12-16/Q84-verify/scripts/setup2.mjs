import * as H from './hl.mjs';
import {rpc,load} from './lib.mjs';
const C=load().coach;const em=n=>`qa-q84-${n}@example.test`;
const br=await H.launch();
async function addKid(who,nm,k,first){
 const c=await H.ctx(br);const p=await c.newPage();await H.psignin(p,em(who));
 if(!first){await p.getByRole('button',{name:'Add a child'}).first().click();await p.waitForTimeout(1000);await p.getByLabel('Child name').fill(nm);await p.getByRole('button',{name:'Save child'}).click();await p.waitForTimeout(4000);}
 return {c,p};
}
// parent A: Kabir
let {c,p}=await addKid('parenta','QA Q84 Kabir','a2',false);
await p.getByRole('button',{name:'Connect a coach'}).first().click({timeout:8000}).catch(async()=>{await H.els(p)});await p.waitForTimeout(1200);
await p.getByLabel('Coach invitation code',{exact:true}).fill(C.inv.a2);await p.getByRole('combobox',{name:'Child receiving this feedback'}).selectOption({label:'QA Q84 Kabir'});await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(3000);
await p.getByRole('checkbox',{name:'This is the right coach and child'}).check();await p.getByRole('button',{name:'Request coach approval'}).click();await p.waitForTimeout(4000);await c.close();
// parent B
c=await H.ctx(br);p=await c.newPage();await H.psignin(p,em('parentb'));
await p.getByLabel('Your parent name',{exact:true}).fill('QA Q84 parentb');await p.getByLabel('Family name',{exact:true}).fill('QA Q84 Family B');await p.getByRole('button',{name:'Create my family workspace'}).click();await p.waitForTimeout(5000);
await p.getByRole('button',{name:'Add my first child'}).click();await p.waitForTimeout(1000);await p.getByLabel('Child name').fill('QA Q84 Meera');await p.getByRole('button',{name:'Save child'}).click();await p.waitForTimeout(4000);
await p.getByRole('button',{name:'Connect a coach'}).first().click();await p.waitForTimeout(1200);await p.getByLabel('Coach invitation code',{exact:true}).fill(C.inv.b1);await p.getByRole('combobox',{name:'Child receiving this feedback'}).selectOption({label:'QA Q84 Meera'});await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(3000);
await p.getByRole('checkbox',{name:'This is the right coach and child'}).check();await p.getByRole('button',{name:'Request coach approval'}).click();await p.waitForTimeout(4000);
await br.close();
const pn=(await rpc('get_coach_parent_requests',{target_academy:C.academy},C.token)).body;console.log(pn.length,'requests');
for(const q of pn){const x=await rpc('review_parent_connection_request',{target_request:q.id??q.request_id,approve:true},C.token);console.log('approve',x.status);}
