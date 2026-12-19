import {dd} from './att3.mjs'; import {trace} from './t.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p); const ev=[]; trace(p,ev,/rpc\/[a-z_]*(handoff|publish|feedback|share)[a-z_]*/);
 const sc=async(n)=>{ await p.getByRole('button',{name:/Share approved feedback to Parent/}).scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,'core-feedback-observations-X-020',n); };
 log('shared btn disabled before ticking: '+await p.getByRole('button',{name:'Share approved feedback to Parent'}).isDisabled()); await sc('01-before-confirm');
 await p.getByRole('checkbox',{name:/I reviewed the feedback, recipients and media/}).click(); await p.waitForTimeout(500);
 log('after tick, disabled='+await p.getByRole('button',{name:'Share approved feedback to Parent'}).isDisabled()); 
 await p.getByRole('checkbox',{name:/I reviewed the feedback, recipients and media/}).click(); log('untick -> disabled='+await p.getByRole('button',{name:'Share approved feedback to Parent'}).isDisabled());
 log('events so far (cancel path): '+ev.length);
}
