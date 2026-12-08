import {dd} from './att3.mjs'; import {trace} from './t.mjs';
const sect=async(p,L)=>{ const t=await L.text(p,60000); const a=t.indexOf('Follow-ups'); const b=t.indexOf('Announce to a batch'); return t.slice(a,b>a?b:a+900).replace(/\n+/g,' | '); };
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/(add|close)_followup/);
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(3000);
 const T=p.getByLabel('Follow-up title',{exact:true}), A=p.getByRole('button',{name:'Add follow-up',exact:true});
 const shot=async(id,n)=>{ await T.scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,id,n); };
 const n0=(await sect(p,L)).split('Double tap item').length-1;
 await T.fill('Double tap item'); await A.dblclick(); await p.waitForTimeout(4500); const s1=await sect(p,L); log('A dbl-tap: items titled "Double tap item" = '+(s1.split('Double tap item').length-1-n0)+' rpc add calls='+ev.filter(e=>/add_followup/.test(e)).length); await shot('followups-SC-009','01-double-tap');
 // failed add keeps title
 await p.route('**/rest/v1/rpc/add_followup',r=>r.abort('failed')); await T.fill('Keep me after failure'); await A.click(); await p.waitForTimeout(2500);
 log('B failed add (route abort): field="'+await T.inputValue()+'" msg: '+(await sect(p,L)).split('|').filter(x=>/could not|Could not|Check the connection/i.test(x)).join('|')); await shot('followups-SC-009','02-failed-add'); await p.unroute('**/rest/v1/rpc/add_followup');
 await A.click(); await p.waitForTimeout(3500); log('B2 retry after failure: field="'+await T.inputValue()+'" count="Keep me after failure"='+((await sect(p,L)).split('Keep me after failure').length-1));
 // close
 await p.getByRole('button',{name:'Close Double tap item as Done',exact:true}).first().click(); await p.waitForTimeout(3500); log('C closed: '+(await sect(p,L)).split('|').filter(x=>/Closed|Double tap/.test(x)).join('|')); await shot('followups-SC-005-V2','01-closed-done');
 // load failure
 await p.route('**/rest/v1/coach_followups**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await p.waitForTimeout(3500);
 log('D load failure: '+(await sect(p,L)).slice(0,300)); await p.getByRole('heading',{name:'Follow-ups'}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,'followups-SC-009','03-load-failure');
 await p.unroute('**/rest/v1/coach_followups**'); await p.getByRole('button',{name:'Try again',exact:true}).first().click(); await p.waitForTimeout(3000); log('D2 after Try again: '+(await sect(p,L)).slice(0,200)); await L.shot(p,'followups-SC-009','04-try-again');
 log(ev.map(e=>e.slice(0,160)).join('\n'));
}
