import * as H from './hl.mjs';
const b=await H.launch();const c=await H.ctx(b,{storageState:undefined});const p=await c.newPage();
await p.goto(H.BASE+'/');await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Create an account'}).click();await p.waitForTimeout(800);
// mismatch confirm test
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q96-tutor@example.test');
const pw=p.locator('input[type=password]');console.log('pw inputs',await pw.count());
await pw.nth(0).fill(H.PW);await pw.nth(1).fill(H.PW+'x');
await p.getByRole('button',{name:'Create account'}).click();await p.waitForTimeout(2500);
console.log('MISMATCH:',await H.body(p));
await pw.nth(1).fill(H.PW);
await p.getByRole('button',{name:'Create account'}).click();await p.waitForTimeout(5000);
console.log('AFTER:',await H.body(p));await H.els(p);await H.shot(p,'p2','after-signup');
await c.storageState({path:'/tmp/claude-0/s/934626150196/scratchpad/q96-tutor.json'});
await b.close();
