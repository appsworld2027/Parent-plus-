import {dd} from './att3.mjs'; import {trace} from './t.mjs';
const sect=async(p,L)=>{ const t=await L.text(p,12000); const a=t.indexOf('Follow-ups'); const b=t.indexOf('Announce to a batch'); return t.slice(a,b>a?b:a+900).replace(/\n+/g,' | '); };
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/(add|close)_followup/);
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(3000);
 const sc=async(id,n)=>{ await p.getByRole('heading',{name:'Follow-ups'}).first().scrollIntoViewIfNeeded().catch(()=>{}); await p.getByLabel('Follow-up title',{exact:true}).scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,id,n); };
 log('0 empty: '+await sect(p,L)); await sc('followups-SC-002','01-empty');
 const T=p.getByLabel('Follow-up title',{exact:true}), D=p.getByLabel('Follow-up due date',{exact:true}), A=p.getByRole('button',{name:'Add follow-up',exact:true});
 // blank
 await A.click(); await p.waitForTimeout(800); log('1 blank: '+await sect(p,L)); await sc('followups-SC-003','01-blank');
 // 121 chars
 await T.fill('x'.repeat(121)); const len=(await T.inputValue()).length; log('2 typed 121 -> field holds '+len); await A.click(); await p.waitForTimeout(3000); log('2 after add: '+(await sect(p,L)).slice(0,400)); await sc('followups-SC-003','02-121chars');
 // 120 chars
 await T.fill('y'.repeat(120)); await A.click(); await p.waitForTimeout(3000); log('3 120 chars added: '+(await sect(p,L)).slice(0,300)); await sc('followups-SC-003','03-120chars');
 // bad date
 await T.fill('Bad date item'); await D.fill('2026-13-45'); await A.click(); await p.waitForTimeout(1500); log('4 bad date: '+(await sect(p,L)).slice(0,300)); 
 // ordering
 for(const [t,d] of [['C undated item',''],['B due later 20 Dec','2026-12-20'],['A overdue 20 Nov','2026-11-20'],['D overdue 1 Dec','2026-12-01']]){ await T.fill(t); await D.fill(d); await A.click(); await p.waitForTimeout(2800); }
 log('5 order: '+await sect(p,L)); await sc('followups-SC-006','01-order');
 log(ev.length+' rpc events');
}
