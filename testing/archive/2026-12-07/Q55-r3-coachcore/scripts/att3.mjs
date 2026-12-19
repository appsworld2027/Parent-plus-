import {discard} from './h.mjs';
export async function dd(p){ for(let i=0;i<3;i++){ for(const n of ['Discard old draft and continue','Discard changes']){ const b=p.getByRole('button',{name:n,exact:true}); if(await b.count()){ await b.first().click().catch(()=>{}); await p.waitForTimeout(1500);} } } }
export async function openClass(p,label){ await dd(p);
 const bk=p.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await p.waitForTimeout(500); await dd(p); }
 await p.getByRole('tab',{name:'Schedule',exact:true}).click(); await p.waitForTimeout(1800); await dd(p);
 await p.getByRole('button',{name:'Open attendance for Clay Juniors on '+(label||'Mon, 7 Dec'),exact:true}).first().click(); await p.waitForTimeout(2500); await dd(p); }
export async function mark(p,marks,save=true){ for(const [n,m] of Object.entries(marks)) await p.getByRole('radio',{name:`${n}: ${m}`,exact:true}).click();
 if(save){ await p.getByRole('button',{name:'Save attendance to class'}).click(); await p.waitForTimeout(4500);} }
