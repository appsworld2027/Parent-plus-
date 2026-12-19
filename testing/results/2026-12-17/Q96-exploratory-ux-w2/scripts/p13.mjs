import * as H from './ui.mjs';
import {signin,get,short} from './lib.mjs';
for(const n of ['owner','ownerb','gym']){const t=await signin(n);const r=await get('academies?select=id,name&limit=3',t.token);console.log(n,r.status,short(r.body,200));}
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
await p.goto(H.BASE+'/');await p.waitForTimeout(3000);
await p.getByRole('textbox',{name:'Email address'}).fill('qa-q96-owner@example.test');await p.locator('input[type=password]').first().fill(H.PW);await p.getByRole('button',{name:'Sign in'}).click();
await p.waitForTimeout(9000);console.log((await H.body(p)).slice(0,400));await H.shot(p,'p13','owner');await b.close();
