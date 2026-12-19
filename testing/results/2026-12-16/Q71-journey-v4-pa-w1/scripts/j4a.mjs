import * as H from './hl.mjs';import {load,rpc,short,signin} from './lib.mjs';
const C=load().coach;const rec=H.rec;const base={plan_ref:'J-PA-4-V4',phase:'4 Feedback and parent communication'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q71-parenta@example.test');
await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).waitFor({timeout:40000});await p.getByRole('tab',{name:/Choose child QA Q71 Ria/}).click();await p.waitForTimeout(2500);
const now=new Date().toISOString();
const pA=await signin('parentA');
// card 2 = evening (23:30-23:55 IST)
w.rpc.length=0;await p.getByRole('button',{name:'Missing today'}).nth(1).click();await p.waitForTimeout(3000);
const st=(await rpc('get_parent_today_signals',{},pA.token)).body.find(x=>x.session_id===C.sess.evening&&x.student_id===C.kids.a1);
const al=await H.alerts(p);const t=await H.body(p);const j=t.indexOf('Today’s class');
rec({...base,row_id:'Q71-J4-05',expected_before_run:'While a class is still running/upcoming today, tapping "Missing today" saves the signal (server shows kind=missing_today for Ria) and the card confirms it (e.g. a selected/sent state and a way to undo).',steps:'Ria tab > Today\'s class (evening card, time '+now+') > Missing today',actual:`rpc=${w.rpc.join(';')} serverKind=${st?.kind} alert="${al}" cardText=${t.slice(j,j+300)}`,status:(st?.kind==='missing_today')?'PASS':(w.rpc.some(x=>/send_parent_signal 403/.test(x))?'BLOCKED':'FAIL'),reason_if_not_pass:'class may have ended before the tap (server refuses after ends_at 18:25Z); see J4-06',evidence:await H.shot(p,'Q71-J4-05','signal')});
await b.close();
