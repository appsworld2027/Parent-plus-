export default async function(S,log,args){ const L=S.L,page=S.pages.owner.page; const t0=Date.now(); await L.home(page); await L.settle(page); log('ms',Date.now()-t0);
 const t=await L.texts(page,12000); const i=t.search(/absen|Attendance alert/i); log('TODAY-ALERT',i<0?'NONE':t.slice(Math.max(0,i-200),i+900));
 const links=await page.locator('a').evaluateAll(as=>as.map(a=>[a.innerText,a.href]).filter(x=>/wa\.me|whatsapp/i.test(x[1])));
 log('WALINKS',JSON.stringify(links));
 log('BTN',JSON.stringify(await page.getByRole('button').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')||x.innerText).filter(s=>/messag|whats|absen/i.test(s||'')))));
 await L.shot(page,args[0]||'attendance-patterns-X-002','01-today'); log(JSON.stringify(page.__log)); }
