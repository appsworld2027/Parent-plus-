import * as H from './ui.mjs';
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await p.goto(H.BASE+'/');await p.waitForTimeout(3000);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q96-ownerb@example.test');await p.locator('input[type=password]').first().fill(H.PW);await p.getByRole('button',{name:'Sign in'}).click();
const t0=Date.now();await p.getByRole('textbox',{name:'Your name'}).waitFor({timeout:60000});console.log('onboarding visible after ms',Date.now()-t0);
await p.getByRole('textbox',{name:'Your name'}).fill('Rohit Jain');await p.getByRole('radio',{name:'M'}).click();
await p.getByRole('checkbox',{name:'Music'}).click();await p.waitForTimeout(600);
await p.getByRole('textbox',{name:'Academy name'}).fill('Q96 Beta Music Academy');
await p.getByRole('button',{name:'Create my workspace'}).click();await p.waitForTimeout(10000);console.log((await H.body(p)).slice(0,160));await b.close();
