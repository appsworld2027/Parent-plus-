import * as H from './hl.mjs';import {load,get,short,signin} from './lib.mjs';
const C=load().coach;await signin('parentA');
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q84-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q84 Ria/}).click();await p.waitForTimeout(3500);
for(const i of [0,1]){w.rpc.length=0;await p.getByRole('button',{name:'Missing today'}).nth(i).click();await p.waitForTimeout(3500);console.log('card',i,w.rpc.filter(x=>/signal/.test(x)),'alert=',await H.alerts(p));await H.shot(p,'V71-J4-06','card'+i);}
await br.close();
