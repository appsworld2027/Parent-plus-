import {dd} from './att3.mjs';
export default async function({getPage,L,log}){ const p=await getPage('coachb'); await dd(p);
 { const r=p.getByRole('button',{name:'Remove device draft',exact:true}); if(await r.count()){ await r.click(); await p.waitForTimeout(1000);} }
 await p.getByRole('tab',{name:'Post',exact:true}).click(); await p.waitForTimeout(2000);
 const op=p.getByRole('button',{name:'Open recorded observation'}); const n=await op.count(); log('recorded observations listed: '+n);
 // find the Ria one
 const hist=(await L.text(p,9000)).split('\n'); 
 for(let i=0;i<n;i++){ await op.nth(i).click(); await p.waitForTimeout(1500); const v=await p.getByLabel('Observation text',{exact:true}).inputValue().catch(()=>''); if(v==='Rolled a smooth ball today') break; await p.getByRole('button',{name:'Start a new update'}).click().catch(()=>{}); await p.waitForTimeout(800); const r=p.getByRole('button',{name:'Remove device draft',exact:true}); if(await r.count()) await r.click(); }
 log('editing: '+await p.getByLabel('Observation text',{exact:true}).inputValue());
 for(const t of ['Rolled a smooth ball today, edit two','Rolled a smooth ball today, edit three','Rolled a smooth ball today, final edit']){ await p.getByLabel('Observation text',{exact:true}).fill(t); await p.getByRole('button',{name:'Save feedback changes'}).click(); await p.waitForTimeout(3500); }
 const tx=await L.text(p,9000); const a=tx.indexOf('Recent saved versions'); log('versions: '+tx.slice(a,a+900).replace(/\n+/g,' | ')); await p.getByText('Recent saved versions').first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(p,'core-feedback-observations-X-034','01-revisions');
 await p.getByRole('button',{name:'Review and share to Parent'}).click(); await p.waitForTimeout(3500);
 log('share btn disabled after edit (must tick review again): '+await p.getByRole('button',{name:/Share approved feedback to Parent/}).isDisabled()+'; tick state='+await p.getByRole('checkbox',{name:/I reviewed the feedback/}).getAttribute('aria-checked'));
 const t2=await L.text(p,9000); const b=t2.indexOf('Held feedback and review history'); log('held/history: '+t2.slice(b,b+700).replace(/\n+/g,' | ')); await L.shot(p,'core-feedback-observations-CP8.3-B','01-must-review-again'); }
