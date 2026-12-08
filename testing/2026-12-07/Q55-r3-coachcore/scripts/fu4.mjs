import {dd} from './att3.mjs';
const sect=async(p,L)=>{ const t=await L.text(p,200000); const a=t.indexOf('Follow-ups'); const b=t.indexOf('Announce to a batch'); return t.slice(a,b>a?b:a+900).replace(/\n+/g,' | '); };
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p);
 const T=p.getByLabel('Follow-up title',{exact:true}), A=p.getByRole('button',{name:'Add follow-up',exact:true});
 await p.getByRole('button',{name:'Close A overdue 20 Nov as Done',exact:true}).first().click(); await p.waitForTimeout(3500);
 await A.click(); await p.waitForTimeout(3500); const s2=await sect(p,L); log('after closing one then add: listed? '+s2.includes('The 201st open item')+' msg '+s2.split('|').filter(x=>/could not|Could not|added/i.test(x)).join('|')); await T.scrollIntoViewIfNeeded(); await L.shot(p,'followups-SC-004','02-after-close-room'); }
