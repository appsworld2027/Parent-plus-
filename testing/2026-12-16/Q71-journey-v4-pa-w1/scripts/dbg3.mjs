import * as H from './hl.mjs';import {load,rpc,short} from './lib.mjs';
const C=load().coach;
console.log(short((await rpc('get_coach_feedback_reactions',{target_academy:C.academy},C.token)).body,500));
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await H.psignin(p,'qa-q71-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).waitFor({timeout:40000});await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).click();await p.waitForTimeout(3000);
console.log(await p.getByRole('button',{name:'Thank you'}).first().evaluate(e=>e.outerHTML.slice(0,300)));
const t=await H.body(p);const i=t.indexOf('Let your coach know');console.log(t.slice(i,i+200));
await b.close();
