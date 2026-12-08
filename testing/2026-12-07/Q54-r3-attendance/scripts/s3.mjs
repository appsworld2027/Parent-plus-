export default async function({getPage,L,log}){ const page=await getPage('parent'); const ev=[];
 page.on('response',async r=>{ if(r.request().method()==='POST'&&/supabase/.test(r.url())) ev.push(r.status()+' '+r.url().replace(/^.*v1\//,'').slice(0,60)+' '+((await r.text().catch(()=>''))||'').slice(0,200)); });
 await page.getByRole('button',{name:'Refresh family records'}).click(); await page.waitForTimeout(3000);
 for(const i of [0,1]){ const b=page.getByRole('button',{name:'Missing today',exact:true}).nth(i); await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(3500); log('tap '+i+': '+(await L.text(page,3500)).split('\n').filter(l=>/could not|sent|Thanks|told|signal/i.test(l)).slice(0,3).join(' / ')); }
 log(ev.join('\n')); }
