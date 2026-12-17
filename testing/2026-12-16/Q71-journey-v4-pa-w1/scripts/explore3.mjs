import * as H from './hl.mjs';import {load} from './lib.mjs';
const s=load();const code=s.coach.inv.c1_d;
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await p.goto(H.BASE+'/parent#invite='+code);await p.waitForTimeout(3000);console.log(p.url().slice(0,80));console.log((await H.body(p)).slice(0,300));
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q71-parentd@example.test');await p.getByLabel('Password',{exact:true}).fill(H.PW);await p.getByRole('button',{name:'Sign in',exact:true}).click();await p.waitForTimeout(5000);
console.log((await H.body(p)).slice(0,300));
await p.getByLabel('Your parent name',{exact:true}).fill('QA Q71 Parent D');await p.getByLabel('Family name',{exact:true}).fill('QA Q71 Family D');await p.getByRole('button',{name:'Create my family workspace'}).click();await p.waitForTimeout(5000);
console.log('--after family');console.log((await H.body(p)).slice(0,900));await H.els(p);await H.shot(p,'explore','after-family');
await b.close();
