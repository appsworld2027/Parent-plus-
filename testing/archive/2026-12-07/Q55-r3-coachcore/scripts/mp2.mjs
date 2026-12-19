import {dd} from './att3.mjs'; import {newOne} from './fo5.mjs';
export default async function({getPage,L,log,q}){ const p=await getPage('coachb'); const kid=q.get('kid')||'Ria Test';
 await newOne(p,kid,L); await p.getByLabel('Linked class (optional)',{exact:true}).selectOption({label:'2026-12-07 16:00'}); await p.waitForTimeout(1500); await p.getByRole('button',{name:kid,exact:true}).click(); await p.waitForTimeout(500);
 await p.getByLabel('Observation text',{exact:true}).fill(q.get('text')||'Pinch pot class: lovely coil work'); await p.getByRole('button',{name:'Save feedback'}).click(); await p.waitForTimeout(3500);
 await p.getByRole('button',{name:'Review and share to Parent'}).click(); await p.waitForTimeout(4500);
 const t=await L.text(p,12000); const a=t.indexOf('Who should receive this?'); log(t.slice(a,a+1800).replace(/\n+/g,' | ')); await p.getByText('Who should receive this?').first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,q.get('shot')||'mp2','review-media'); }
