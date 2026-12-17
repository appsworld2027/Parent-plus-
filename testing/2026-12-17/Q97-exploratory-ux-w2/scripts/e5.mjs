import * as H from './hl.mjs';import {load,rpc,save} from './lib.mjs';
const s=load();const C=s.coach;
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
const say=async(l,n=1000)=>{console.log('##',l);console.log((await H.body(p)).slice(0,n));console.log('alerts:',await H.alerts(p));await H.shot(p,'E5',l);};
await H.psignin(p,'qa-q97-parenta@example.test');
await p.getByRole('button',{name:'Connect a coach'}).first().click();await p.waitForTimeout(1200);
// wrong code first
await p.getByLabel('Coach invitation code',{exact:true}).fill('deadbeef');await p.getByRole('combobox',{name:'Child receiving this feedback'}).selectOption({label:'QA Q97 Ria'});await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(3000);await say('01-bad-code');await p.getByLabel('Coach invitation code',{exact:true}).fill('ab'.repeat(32));await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(3000);await say('01b-wrong-64');
await p.getByLabel('Coach invitation code',{exact:true}).fill(C.inv.a1);await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(3000);await say('02-review-step',1400);
console.log('requestDisabledBeforeCheck',await p.getByRole('button',{name:'Request coach approval'}).isDisabled());
await p.getByRole('checkbox',{name:'This is the right coach and child'}).check();await p.getByRole('button',{name:'Request coach approval'}).click();await p.waitForTimeout(4000);await say('04-pending',1500);
await p.reload();await p.waitForTimeout(5000);await say('05-pending-reload',1500);
const pn=(await rpc('get_coach_parent_requests',{target_academy:C.academy},C.token)).body;console.log(pn.length, Object.keys(pn[0]||{}));
const m=pn.find(x=>/Ria/.test(JSON.stringify(x)));console.log('approve',(await rpc('review_parent_connection_request',{target_request:m.id??m.request_id,approve:true},C.token)).status);
await p.reload();await p.waitForTimeout(6000);await say('06-approved',2500);
console.log(w.errs,w.bad);await b.close();
