import * as H from './hl.mjs';import {load,rpc,get,save,short} from './lib.mjs';
const s=load();const C=s.coach;const code=C.inv.c1_f;const E='qa-q71-parentf@example.test';const rec=H.rec;
const base={plan_ref:'J-PA-1-V4',phase:'1 Discover and sign up'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,E);
await p.getByRole('button',{name:'Add my first child'}).click();await p.waitForTimeout(1000);await p.getByLabel('Child name').fill('QA Q71 Zed');await p.getByLabel('Birth date (optional)').fill('2016-05-04');await p.getByRole('button',{name:'Save child'}).click();await p.waitForTimeout(4000);await p.getByRole('button',{name:'Connect a coach'}).first().click();await p.waitForTimeout(1500);
console.log((await H.body(p)).slice(0,500));
await p.getByLabel('Coach invitation code',{exact:true}).fill(code);
let ex='With no child chosen the Review coach invitation button is disabled (no request can be sent without choosing the child; no auto-match).';
const dis=await p.getByRole('button',{name:'Review coach invitation'}).isDisabled();
rec({plan_ref:'J-PA-1-V4',phase:'1 Discover and sign up',row_id:'Q71-J1-08',expected_before_run:ex,steps:'open Connect a coach > paste code > no child chosen',actual:`reviewDisabled=${dis}`,status:dis?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J1-08','nochild')});

await p.getByRole('combobox',{name:'Child receiving this feedback'}).selectOption({label:'QA Q71 Zed'}).catch(async e=>{console.log('sel err',e.message.slice(0,100));await H.els(p)});
await p.getByRole('button',{name:'Review coach invitation'}).click();await p.waitForTimeout(3000);
console.log('--review');console.log((await H.body(p)).slice(0,900));await H.els(p);await H.shot(p,'explore','review');
save(s);await b.close();
