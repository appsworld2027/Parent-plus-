import * as H from './hl.mjs';import {load,rpc,get,short,signin} from './lib.mjs';
const C=load().coach;const pA=await signin('parentA');await signin('coach');
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q84-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q84 Ria/}).click();await p.waitForTimeout(3500);
w.rpc.length=0;await p.getByRole('button',{name:'Thank you'}).click();await p.waitForTimeout(3000);
let t=await H.body(p);console.log('J4-04 rpc',w.rpc.filter(x=>/react/.test(x)),'text',/Thank you · sent to coach/.test(t));
const rr=await rpc('get_coach_feedback_reactions',{target_academy:C.academy},load().coach.token);console.log('coach read',rr.status,short(rr.body,200));
await p.reload();await p.getByRole('tab',{name:/Choose child QA Q84 Ria/}).click();await p.waitForTimeout(3500);t=await H.body(p);console.log('after reload sent state',/sent to coach/.test(t));
// J3-09
const inp=p.getByLabel(/date/i).first();await inp.fill('2026-13-45');await p.getByRole('button',{name:'Refresh attendance'}).click();await p.waitForTimeout(2000);t=await H.body(p);console.log('J3-09',/Enter a valid class date/.test(t));await H.shot(p,'V71-J3-09','baddate');
// J3-03 attendance default date text
await p.reload();await p.getByRole('tab',{name:/Choose child QA Q84 Ria/}).click();await p.waitForTimeout(3500);t=await H.body(p);const k=t.indexOf('Class attendance');console.log('J3-03 shape',t.slice(k,k+330));
await br.close();
