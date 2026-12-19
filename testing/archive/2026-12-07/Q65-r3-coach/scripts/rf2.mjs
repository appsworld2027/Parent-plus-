export default async function({page,L,log,q}){ const ev=[]; page.on('response',async r=>{ if(/supabase\.co/.test(r.url())&&r.request().method()!=='OPTIONS'&&(r.status()>=400||/fee|invoice|billing/.test(r.url()))) ev.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+\//,'').slice(0,120)+' '+((await r.text().catch(()=>''))||'').slice(0,200)); });
 page.on('requestfailed',r=>ev.push('FAILED '+r.url().replace(/^https:\/\/[^/]+\//,'').slice(0,100)+' '+r.failure()?.errorText));
 await page.getByRole('button',{name:'Refresh fees'}).click(); await page.waitForTimeout(8000); log(ev.join('\n')); }
