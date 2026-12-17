import * as H from './hl.mjs';import {load} from './lib.mjs';
const C=load().coach;
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
const say=async(l)=>{console.log('##',l,'|',p.url().replace(/invite=[a-f0-9]+/,'invite=[c]'));console.log((await H.body(p)).slice(0,900));await H.shot(p,'E2',l);};
await p.goto(H.BASE+'/parent#invite='+C.inv.a1);await p.waitForTimeout(3500);await say('01-signedout-invite');
await p.getByRole('button',{name:'Create an account'}).click();await p.waitForTimeout(1200);await say('02-signup');
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q97-parenta@example.test');await p.getByLabel('Password',{exact:true}).fill(H.PW);await p.getByLabel('Confirm password',{exact:true}).fill(H.PW);
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(4000);await say('03-after-signup');
console.log(w.errs,w.bad);await b.close();
