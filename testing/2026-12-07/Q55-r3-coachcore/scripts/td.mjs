import {dd} from './att3.mjs';
export default async function({getPage,L,log,q}){ const p=await getPage('coachb'); await dd(p); const bk=p.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await p.waitForTimeout(500); await dd(p);} 
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(4000); const t=await L.text(p,9000); 
 const a=t.indexOf(q.get('from')||'Needs you'); log(t.slice(a,a+(+q.get('n')||1800)).replace(/\n+/g,' | ')); await L.shot(p,'td',q.get('tag')||'today'); }
