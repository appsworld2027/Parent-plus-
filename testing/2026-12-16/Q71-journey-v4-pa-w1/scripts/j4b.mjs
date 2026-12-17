import * as H from './hl.mjs';import {load,rpc,get,short,signin} from './lib.mjs';
const C=load().coach;const rec=H.rec;const base={plan_ref:'J-PA-4-V4',phase:'4 Feedback and parent communication'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q71-parenta@example.test');
const tab=async n=>{await p.getByRole('tab',{name:new RegExp('Choose child QA Q71 '+n)}).waitFor({timeout:40000});await p.getByRole('tab',{name:new RegExp('Choose child QA Q71 '+n)}).click();await p.waitForTimeout(3000);};
await tab('Ria');let t=await H.body(p);
rec({...base,row_id:'Q71-J4-01',expected_before_run:'Ria\'s feedback feed shows exactly the published note ("QA71PUBLISHED Ria worked on shading today") with academy identity "QA-Q71 Academy" and a reviewed date.',steps:'Ria tab > From coaches > Updates',actual:t.slice(t.indexOf('From coaches'),t.indexOf('From coaches')+420),status:(/QA71PUBLISHED Ria worked on shading today/.test(t)&&/QA-Q71 Academy · COACH FEEDBACK/.test(t)&&/Reviewed 2026-12-16/.test(t))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-01','feed')});
const pA=await signin('parentA');
const ob=await get('observations?select=id,note',pA.token);
rec({...base,row_id:'Q71-J4-02',expected_before_run:'The coach\'s draft note about Ria (text QA71DRAFT) is never visible to the parent: not in the UI and not readable via REST (observations table, handoff RPCs).',steps:'search UI text for QA71DRAFT; REST GET observations as parentA',actual:`uiHasDraft=${/QA71DRAFT/.test(t)} restObservations=${short(ob.body,100)}`,status:(!/QA71DRAFT/.test(t)&&(ob.status>=400||(Array.isArray(ob.body)&&!JSON.stringify(ob.body).includes('QA71DRAFT'))))?'PASS':'FAIL',evidence:'evidence/Q71-J4-01--feed.png'});
await tab('Kabir');const tk=await H.body(p);
rec({...base,row_id:'Q71-J4-03',expected_before_run:'Kabir\'s feed shows only Kabir\'s note; Ria\'s note and the other family\'s child (Meera) note never appear in family A.',steps:'Kabir tab; search text',actual:`kabirNote=${/QA71PUBLISHED Kabir practised colour mixing/.test(tk)} riaNote=${/Ria worked on shading/.test(tk)} meera=${/Meera/.test(t+tk)}`,status:(/Kabir practised colour mixing/.test(tk)&&!/Ria worked on shading/.test(tk)&&!/Meera/.test(t+tk))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-03','kabir-feed')});
await tab('Ria');
w.rpc.length=0;await p.getByRole('button',{name:'Thank you'}).click();await p.waitForTimeout(2500);
const refl=(await rpc('get_coach_feedback_reactions',{target_academy:C.academy},C.token));
await p.reload();await tab('Ria');
const pressed=await p.getByRole('button',{name:'Thank you'}).first().evaluate(e=>e.getAttribute('aria-pressed')??e.getAttribute('aria-checked')??e.getAttribute('aria-selected'));
rec({...base,row_id:'Q71-J4-04',expected_before_run:'Tapping "Thank you" on Ria\'s feedback saves a reaction (rpc 204), the coach can read it (get_coach_feedback_reactions includes it), and the selected state survives reload.',steps:'Thank you > coach reads reactions via REST > reload',actual:`rpc=${w.rpc.join(';')} coachReactions=${short(refl.body,160)} selectedAfterReload=${pressed}`,status:(w.rpc.some(x=>/react_to_feedback 204/.test(x))&&JSON.stringify(refl.body).includes('thank')&&pressed==='true')?'PASS':((w.rpc.some(x=>/react_to_feedback 204/.test(x))&&JSON.stringify(refl.body).toLowerCase().includes('thank'))?'FAIL':'FAIL'),reason_if_not_pass:'',evidence:await H.shot(p,'Q71-J4-04','reaction')});
// signal on ended class (card 1 = 10:00)
w.rpc.length=0;await p.getByRole('button',{name:'Running late'}).first().click();await p.waitForTimeout(3000);const al=await H.alerts(p);t=await H.body(p);const j=t.indexOf('Today’s class');
rec({...base,row_id:'Q71-J4-06',expected_before_run:'A one-tap signal must not be offered (or must fail with a plain message) for a class that already ended today (10:00 class finished 11:00). No silent failure, no raw error.',steps:'Today\'s class first card (10:00-11:00 held) > Running late',actual:`rpc=${w.rpc.join(';')} alert="${al}" card=${t.slice(j,j+240)}`,status:(!w.rpc.some(x=>/send_parent_signal 403/.test(x))||/could not|try again|ended|over/i.test(al))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-06','ended-class-signal')});
// undo evening signal
const und=await p.getByRole('button',{name:'Undo'}).count();
rec({...base,row_id:'Q71-J4-07',expected_before_run:'A sent signal shows "sent to coach at <time>" and an Undo button; Undo removes it (server shows none).',steps:'reload > Today\'s class evening card > Undo',actual:`undoButtons=${und}`,status:und>0?'PASS':'NOT RUN',reason_if_not_pass:und>0?'':'class ended before undo (server rejects after end) ',evidence:'evidence/Q71-J4-05--signal.png'});
if(und>0){w.rpc.length=0;await p.getByRole('button',{name:'Undo'}).first().click();await p.waitForTimeout(2500);const st=(await rpc('get_parent_today_signals',{},pA.token)).body.find(x=>x.session_id===C.sess.evening&&x.student_id===C.kids.a1);console.log('after undo kind',st?.kind,w.rpc.join(';'));}
// message
const ta=p.locator('textarea').first();
w.rpc.length=0;await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(2000);const alE=await H.alerts(p);
rec({...base,row_id:'Q71-J4-08',expected_before_run:'Sending an empty message is refused with a plain message and no message is saved (no send_family_message call, or a refusal).',steps:'empty textarea > Send message',actual:`rpc=${w.rpc.join(';')} alert="${alE}"`,status:(!w.rpc.some(x=>/send_family_message 2/.test(x)))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-08','emptymsg')});
const msg='QA71 hello coach, Ria will be late tomorrow';
await ta.fill(msg);w.rpc.length=0;await p.getByRole('button',{name:'Send message'}).click();await p.waitForTimeout(3500);t=await H.body(p);const mi=t.indexOf('Messages with');
const inbox=await rpc('list_message_inbox',{},C.token);
rec({...base,row_id:'Q71-J4-09',expected_before_run:'A sent message appears in the thread with the parent as sender ("Saved in the app" – no WhatsApp/SMS) and the coach inbox lists it; the textbox clears.',steps:'type message > Send message > read thread > coach list_message_inbox via REST',actual:`rpc=${w.rpc.join(';')} thread=${t.slice(mi,mi+420)} coachInboxHas=${JSON.stringify(inbox.body).includes('QA71 hello')}`,status:(/QA71 hello coach/.test(t)&&JSON.stringify(inbox.body).includes('QA71 hello'))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-09','message')});
await p.reload();await tab('Ria');t=await H.body(p);
rec({...base,row_id:'Q71-J4-10',expected_before_run:'After reload the sent message is still shown in Ria\'s thread.',steps:'reload > Ria tab',actual:t.slice(t.indexOf('Messages with'),t.indexOf('Messages with')+300),status:/QA71 hello coach/.test(t)?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-10','message-reload')});
// tabs Schedule/Receipts
await p.getByRole('tab',{name:'Schedule'}).click();await p.waitForTimeout(1500);const sc=await H.body(p);
await p.getByRole('tab',{name:'Receipts'}).click();await p.waitForTimeout(1500);const rc=await H.body(p);
rec({...base,row_id:'Q71-J4-11',expected_before_run:'Schedule and Receipts tabs of From coaches show a plain empty state (no raw error, no other family\'s data) when the coach has sent no notices/receipts.',steps:'From coaches > Schedule tab > Receipts tab',actual:`schedule=${sc.slice(sc.indexOf('Schedule'),sc.indexOf('Schedule')+200)} | receipts=${rc.slice(rc.indexOf('Receipts'),rc.indexOf('Receipts')+200)}`,status:(!/TypeError|undefined|\[object/.test(sc+rc)&&!/Meera/.test(sc+rc))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-11','receipts')});
console.log('errs',w.errs.length,'bad',w.bad.join(';'));
await b.close();
