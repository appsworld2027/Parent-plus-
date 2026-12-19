import * as H from './hl.mjs';import {load,rpc,get,save,short,signin} from './lib.mjs';
const s=load();const C=s.coach;const rec=H.rec;const base={plan_ref:'J-PA-1-V4',phase:'1 Discover and sign up'};
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();const w=H.watch(p);
await H.psignin(p,'qa-q71-parentd@example.test');
const attempt=async(label,codeVal)=>{
  await p.getByRole('button',{name:'Connect a coach'}).first().click();await p.waitForTimeout(1200);
  await p.getByLabel('Coach invitation code',{exact:true}).fill(codeVal);
  await p.getByRole('combobox',{name:'Child receiving this feedback'}).selectOption({label:'QA Q71 Zed'});
  w.rpc.length=0;
  const btn=p.getByRole('button',{name:'Review coach invitation'});const dis=await btn.isDisabled();
  if(!dis){await btn.click();await p.waitForTimeout(3000);}
  const d=(await p.getByRole('dialog').innerText().catch(()=>'')).replace(/\n+/g,' | ');
  const al=await H.alerts(p);const shot=await H.shot(p,'Q71-J1-'+label,'attempt');
  const r={dis,d,al,shot,rpc:w.rpc.join(';')};
  await p.goto(H.BASE+'/parent');await p.waitForTimeout(3500);return r;};
const mk=(id,label,ex,r,okFn)=>rec({...base,row_id:id,expected_before_run:ex,steps:label,actual:`reviewDisabled=${r.dis} alert="${r.al}" dialogTail=${r.d.slice(-200)} rpc=${r.rpc}`,status:okFn(r)?'PASS':'FAIL',evidence:r.shot});
const noLeak=r=>!/QA-Q71 Academy|Wrongg|Expired|Reuse/.test(r.d.replace(/Connect your coach.*?Request coach approval/,''));
let r=await attempt('13','a'.repeat(64).replace(/a/g,()=>'ab12'[Math.floor(Math.random()*4)]));
mk('Q71-J1-13','unknown (well-formed random) 64-hex code > Review','A well-formed but unknown invitation code is refused with the generic message "Invitation unavailable for this account" (no hint whether a code exists); nothing is requested.',r,r=>/unavailable/i.test(r.al+r.d)&&!/Waiting for coach approval|Request coach approval/.test(r.d.split('Review')[0]));
r=await attempt('14',C.inv.e1_d);
mk('Q71-J1-14','expired code (48 h lifetime, expired by SQL on own row) > Review','An expired invitation is refused with the same generic message; no academy name or child name is revealed.',r,r=>/unavailable/i.test(r.al+r.d)&&!/QA-Q71 Academy|Expired/.test(r.al));
r=await attempt('15',C.inv.e2_c);
mk('Q71-J1-15','code bound to another guardian e-mail (parentC) opened by parentD > Review','An invitation issued for a different guardian e-mail is refused with the generic message; the academy and child names are not revealed to the wrong account.',r,r=>/unavailable/i.test(r.al+r.d)&&!/QA-Q71 Academy|WrongGuardian/.test(r.al));
r=await attempt('16','abc123');
mk('Q71-J1-16','malformed code "abc123" > Review','A malformed code (not 64 hex) is refused plainly or the Review button stays disabled; no server call claims anything.',r,r=>(r.dis||/unavailable|invalid|check/i.test(r.al+r.d))&&!/claim_parent_link/.test(r.rpc));
// reuse: D claims e3 then parentA tries same code
const pD=await signin('parentD');const kids=(await get('family_children?select=id,name',pD.token)).body;console.log('kids',short(kids,200));
const kid=kids.find(k=>k.name==='QA Q71 Zed')?.id;
const first=await rpc('claim_parent_link',{invite_code:C.inv.e3_d,target_child:kid},pD.token);
const pA=await signin('parentA');
const second=await rpc('claim_parent_link',{invite_code:C.inv.e3_d,target_child:kid},pA.token);
const third=await rpc('preview_parent_link',{invite_code:C.inv.e3_d},pA.token);
rec({...base,row_id:'Q71-J1-17',expected_before_run:'A single-use invite already consumed by its guardian cannot be claimed or previewed by another parent; the second claim is refused generically.',steps:'parentD claims e3 code (REST) > parentA claim_parent_link / preview_parent_link with same code',actual:`first=${first.status} second=${second.status} ${short(second.body,80)} preview=${third.status} ${short(third.body,80)}`,status:(first.status<300&&second.status>=400&&third.status>=400&&!/Reuse|QA-Q71/.test(JSON.stringify(second.body)+JSON.stringify(third.body)))?'PASS':'FAIL',evidence:'scripts/j1d.mjs output line Q71-J1-17'});
// sign out
await p.getByRole('button',{name:'My family setup'}).click();await p.waitForTimeout(1500);console.log((await H.body(p)).slice(0,400));await H.els(p);await H.shot(p,'explore','familysetup');
await b.close();
