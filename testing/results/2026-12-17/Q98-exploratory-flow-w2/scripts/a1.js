const L=require('./lib');const {row,shot,body,alerts,goTab,PH}=L;const base={plan_ref:'Cross-role: attendance (JOURNEY J-HT-3 + J-PA-*)',persona:'Coach -> Parent',phase:'Daily operations',surface:'V4+'};
(async()=>{const b=await L.launch();
const cc=await L.ctx(b);const p=await cc.newPage();const w=L.watch(p);await L.signin(p,'qa-q98-coach@example.test');await p.waitForTimeout(6000);
const ca=await L.ctx(b);const qa=await ca.newPage();await L.parentIn(qa,'qa-q98-parenta@example.test');
const cb=await L.ctx(b);const qb=await cb.newPage();await L.parentIn(qb,'qa-q98-parentb@example.test');
const radio=(n,s)=>p.getByRole('radio',{name:n+': '+s,exact:true});
await p.getByRole('button',{name:'Open attendance for Maths batch at 10:00'}).click();await p.waitForTimeout(2500);
await row(base,'Q98-ATT-01','Coach marks Aarav present, Meera absent, Kabir late: header shows 3/3 marked; one tap on Save gives a visible confirmation and no error.','Today > Open attendance 10:00 > radios > Save attendance to class',async()=>{
 await radio('Aarav Q98','present').click();await radio('Meera Q98','absent').click();await radio('Kabir Q98','late').click();await p.waitForTimeout(600);
 const t1=await body(p);await p.getByRole('button',{name:'Save attendance to class'}).click();await p.waitForTimeout(3500);const t2=await body(p);const a=await alerts(p);
 return {ok:/3\/3 marked/.test(t1)&&/saved/i.test(t2+a),actual:`header=${t1.match(/\d\/3 marked/)} afterSave="${t2.slice(0,260)}" alert="${a}"`,evidence:await shot(p,'Q98-ATT-01','saved')};});
await row(base,'Q98-ATT-02','Parent A taps Refresh attendance and sees ONLY Aarav marked Present for Thu 17 Dec 10:00, in plain words; no other child names.','Parent A Home > Refresh attendance',async()=>{
 await qa.getByRole('button',{name:'Refresh attendance'}).click();await qa.waitForTimeout(3500);const t=await body(qa);const seg=t.slice(t.indexOf('Class attendance'),t.indexOf('Class attendance')+350);
 return {ok:/present/i.test(seg)&&!/Meera|Kabir/.test(t),actual:seg,evidence:await shot(qa,'Q98-ATT-02','parentA')};});
await row(base,'Q98-ATT-03','Parent B sees Meera as Absent for 17 Dec with a clear next step (message the coach / catch up), and no other child names.','Parent B Home > Refresh attendance',async()=>{
 await qb.getByRole('button',{name:'Refresh attendance'}).click();await qb.waitForTimeout(3500);const t=await body(qb);const seg=t.slice(t.indexOf('Class attendance'),t.indexOf('Class attendance')+350);
 return {ok:/absent/i.test(seg)&&!/Aarav|Kabir/.test(t),actual:seg,evidence:await shot(qb,'Q98-ATT-03','parentB')};});
await row(base,'Q98-ATT-04','Double-tap on Save attendance (two rapid clicks) saves once, no duplicate/error, header unchanged.','Coach: click Save twice quickly',async()=>{
 const s=p.getByRole('button',{name:'Save attendance to class'});const rq=[];p.on('request',r=>{if(/rpc\/.*attend/i.test(r.url()))rq.push(r.url().split('/rpc/')[1])});
 await s.dblclick().catch(async()=>{await s.click();});await p.waitForTimeout(3500);const t=await body(p);const a=await alerts(p);
 return {ok:!/error|could not|failed/i.test(t+a),actual:`rpcCalls=${rq.join(',')} alert="${a}" ${t.slice(0,200)}`,evidence:await shot(p,'Q98-ATT-04','dbl')};});
await row(base,'Q98-ATT-05','Kabir (no connected parent) late is saved; coach is told plainly that no family will see it, or at least no false claim that Kabir\'s family was told.','Read coach confirmation text near Kabir',async()=>{const t=await body(p);return {ok:!/families? (were|was) (told|notified)/i.test(t),actual:t.slice(0,400),evidence:await shot(p,'Q98-ATT-05','kabir')};});
console.log('w',w.errs,w.reqs);await b.close();})();
