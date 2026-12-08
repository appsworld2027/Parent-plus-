import {dd} from './att3.mjs';
export async function newOne(p,child,L){ { const r=p.getByRole('button',{name:'Remove device draft',exact:true}); if(await r.count()){ await r.click(); await p.waitForTimeout(1200);} } await dd(p); await p.getByRole('tab',{name:'Post',exact:true}).click(); await p.waitForTimeout(1500);
 const n=p.getByRole('button',{name:'Start a new update'}); if(await n.count()){ await n.first().click(); await p.waitForTimeout(800); }
 const dis=p.getByRole('button',{name:'Discard device observation draft'}); if(await dis.count()){ await dis.first().click(); await p.waitForTimeout(1200); const c=p.getByRole('button',{name:'Remove device draft',exact:true}); if(await c.count()){ await c.first().click(); await p.waitForTimeout(1200);} }


 if(!(await p.getByLabel('Feedback batch',{exact:true}).count())){ await p.reload({waitUntil:'networkidle'}); await L.waitToday(p); await dd(p); await p.getByRole('tab',{name:'Post',exact:true}).click(); await p.waitForTimeout(2000); const n2=p.getByRole('button',{name:'Start a new update'}); if(await n2.count()){ await n2.first().click(); await p.waitForTimeout(800);} }
 await p.getByLabel('Feedback batch',{exact:true}).selectOption({label:'Clay Juniors'}); await p.waitForTimeout(1200);
 await p.getByRole('button',{name:'One child'}).click(); await p.waitForTimeout(500); await p.getByRole('button',{name:child,exact:true}).click(); await p.waitForTimeout(300); }
export default async function({getPage,L,log,q}){ const p=await getPage('coachb'); const cases=JSON.parse(q.get('cases')); const child=q.get('child')||'Dev Test';
 for(const [tag,text,rep] of cases){ await newOne(p,child,L); const val=rep?('a'.repeat(rep)):text; await p.getByLabel('Observation text',{exact:true}).fill(val); const held=(await p.getByLabel('Observation text',{exact:true}).inputValue()).length;
  await p.getByRole('button',{name:'Save feedback'}).click(); await p.waitForTimeout(3500); const t=await L.text(p,9000);
  const msg=t.split('\n').filter(l=>/Recorded|recorded in|Enter|Write|Choose|too long|10,000|required|could not|Could not|characters|blank|Add/i.test(l)&&!/Write feedback, save it|Nothing reaches|Observation draft|Edit recorded|Choose a batch/i.test(l)).slice(0,4).join(' | ').slice(0,260);
  log(`${tag}: typed ${val.length} held ${held} -> ${msg}`); await L.shot(p,'fo5',tag); }
}
