import * as H from './hl.mjs';import {load,rpc,get,short,signin} from './lib.mjs';
const C=load().coach;const rec=H.rec;const base={plan_ref:'J-PA-4-V4',phase:'4 Feedback and parent communication'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q71-parenta@example.test');
const tab=async n=>{await p.getByRole('tab',{name:new RegExp('Choose child QA Q71 '+n)}).waitFor({timeout:40000});await p.getByRole('tab',{name:new RegExp('Choose child QA Q71 '+n)}).click();await p.waitForTimeout(3000);};
await tab('Ria');
// reaction currently present from previous run; undo first for a clean tap
if(await p.getByRole('button',{name:'Undo'}).count()){await p.getByRole('button',{name:'Undo'}).first().click();await p.waitForTimeout(2000);}
w.rpc.length=0;await p.getByRole('button',{name:'Thank you'}).click();await p.waitForTimeout(2500);
let t=await H.body(p);const tapped=/Thank you · sent to coach/.test(t);
const co=await rpc('get_coach_feedback_reactions',{since:'2026-12-01T00:00:00Z'},C.token);
await p.reload();await tab('Ria');t=await H.body(p);const persisted=/Thank you · sent to coach/.test(t);
rec({...base,row_id:'Q71-J4-04',expected_before_run:'Tapping "Thank you" on Ria\'s feedback saves a reaction (rpc 204), the card reads "Thank you · sent to coach", the coach can read it (get_coach_feedback_reactions), and the state survives reload.',steps:'Thank you > coach RPC read > reload',actual:`rpc=${w.rpc.filter(x=>/react/.test(x)).join(';')} tappedText=${tapped} coach=${short(co.body,200)} persistedAfterReload=${persisted}`,status:(w.rpc.some(x=>/react_to_feedback 204/.test(x))&&tapped&&persisted&&co.status===200&&JSON.stringify(co.body).toLowerCase().includes('thank'))?'PASS':'FAIL',evidence:await H.shot(p,'Q71-J4-04','reaction')});
await b.close();
