import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await p.goto(H.BASE+'/');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Create an account'}).click();await p.waitForTimeout(1500);
console.log(await H.body(p));await H.els(p);await H.shot(p,'p1','signup');
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q96-tutor@example.test');
await p.locator('input[type=password]').first().fill(H.PW);
await H.els(p);
await b.close();
