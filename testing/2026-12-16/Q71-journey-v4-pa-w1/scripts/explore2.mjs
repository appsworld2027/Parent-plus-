import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await p.goto(H.BASE+'/parent/signup');await p.waitForTimeout(2500);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q71-parentd@example.test');await p.getByLabel('Password',{exact:true}).fill(H.PW);await p.getByLabel('Confirm password',{exact:true}).fill(H.PW);
await p.getByRole('button',{name:'Create account',exact:true}).click();await p.waitForTimeout(6000);
console.log(p.url(),w.auth);console.log((await H.body(p)).slice(0,900));await H.els(p);await H.shot(p,'explore','parent-after-signup');
await b.close();
