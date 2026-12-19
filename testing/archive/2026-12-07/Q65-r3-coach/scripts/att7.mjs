export default async function({page,L,log,q}){ const ev=[]; page.on('response',async r=>{ if(/supabase\.co/.test(r.url())&&r.request().method()!=='OPTIONS') ev.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+\//,'').slice(0,100)+' '+((await r.text().catch(()=>''))||'').slice(0,120)); });
 page.on('console',m=>{ if(m.type()==='error') ev.push('CONSOLE '+m.text().slice(0,200)); });
 await page.getByRole('button',{name:'Attendance for Q65 Clay A at 00:30'}).click(); await page.waitForTimeout(9000); log(ev.join('\n')); log((await L.text(page,400)).replace(/\n/g,' | ')); }
