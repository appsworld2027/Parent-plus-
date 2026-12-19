import {discard} from './h.mjs';
export async function openClass(p,label,time){ await discard(p);
 const bk=p.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await p.waitForTimeout(500); await discard(p); }
 await p.getByRole('tab',{name:'Schedule',exact:true}).click(); await p.waitForTimeout(1800);
 await p.getByRole('button',{name:'Open attendance for Clay Juniors on '+(label||'Mon, 7 Dec'),exact:true}).first().click(); await p.waitForTimeout(2500); await discard(p); }
export async function mark(p,marks,save=true){ for(const [n,m] of Object.entries(marks)) await p.getByRole('radio',{name:`${n}: ${m}`,exact:true}).click();
 if(save){ await p.getByRole('button',{name:'Save attendance to class'}).click(); await p.waitForTimeout(4500);} }
