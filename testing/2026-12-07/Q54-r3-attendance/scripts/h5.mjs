export async function openAtt(p,time='19:00'){ const dd=async()=>{ const b=p.getByRole('button',{name:'Discard old draft and continue'}); if(await b.count()){ await b.click(); await p.waitForTimeout(2500);} const d=p.getByRole('button',{name:'Discard changes',exact:true}); if(await d.count()){ await d.click(); await p.waitForTimeout(500);} };
 await dd(); const bk=p.getByRole('button',{name:'Back to classes',exact:true}); if(await bk.count()){ await bk.click(); await p.waitForTimeout(500); await dd(); }
 await p.getByRole('tab',{name:'Today',exact:true}).click(); await p.waitForTimeout(2500);
 await p.getByRole('button',{name:new RegExp('Open attendance for Weekday U14 at '+time)}).click(); await p.waitForTimeout(2500); await dd(); await p.waitForTimeout(1500); }
