import * as H from './hl.mjs';import {load,rpc,short,signin} from './lib.mjs';
const C=load().coach;const rec=H.rec;const base={plan_ref:'J-PA-4-V4',phase:'4 Feedback and parent communication'};
const pA=await signin('parentA');
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q71-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).waitFor({timeout:40000});await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).click();await p.waitForTimeout(3500);
const sig=async()=>((await rpc('get_parent_today_signals',{},pA.token)).body.filter(x=>x.student_id===C.kids.a1));
console.log('signals rows for Ria',short(await sig(),300));
let t=await H.body(p);const j=t.indexOf('Today’s class');console.log(t.slice(j,j+300));
const n=await p.getByRole('button',{name:'Dropped off'}).count();
if(n){w.rpc.length=0;await p.getByRole('button',{name:'Dropped off'}).first().click();await p.waitForTimeout(3000);}
const k1=(await sig()).find(x=>x.kind);
t=await H.body(p);const sent=/Dropped off · sent to coach/.test(t);
const und=p.locator('text=Dropped off · sent to coach').locator('xpath=ancestor::*[.//*[text()="Undo"]][1]').getByRole('button',{name:'Undo'});
const uc=await und.count();
if(uc){await und.first().click();await p.waitForTimeout(2500);}
const k2=(await sig()).find(x=>x.kind);
rec({...base,row_id:'Q71-J4-07',expected_before_run:'A sent signal ("Dropped off · sent to coach at <time>") has its own Undo; Undo removes the signal on the server (kind becomes empty) and the buttons return.',steps:'Today\'s class (Dec 17 IST session, still running window) > Dropped off > Undo',actual:`cards=${n} serverKindAfterSend=${k1?.kind} sentText=${sent} undoButtons=${uc} serverKindAfterUndo=${k2?.kind??'none'}`,status:(k1?.kind==='dropped_off'&&sent&&uc&&!k2)?'PASS':(n?'FAIL':'BLOCKED'),reason_if_not_pass:n?'':'no class eligible today',evidence:await H.shot(p,'Q71-J4-07','undo-signal')});
await b.close();
