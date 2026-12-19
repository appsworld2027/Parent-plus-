import * as H from './ui.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await p.goto(H.BASE+'/');await p.waitForTimeout(3000);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q96-tutor@example.test');await p.locator('input[type=password]').first().fill(H.PW);
const t0=Date.now();await p.getByRole('button',{name:'Sign in'}).click();
for(const s of [3]){await p.waitForTimeout((s-(Date.now()-t0)/1000)*1000);console.log(s+'s',(await H.body(p)).slice(0,520));}
await H.shot(p,'a2','auth-timeout');
await p.getByRole('button',{name:'Sign in'}).click().catch(()=>{});
await b.close();
