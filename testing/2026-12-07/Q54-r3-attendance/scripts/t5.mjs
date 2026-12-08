export default async function({getPage,L,log}){ const page=await getPage('coach2'); const ev=[];
 page.on('response',async r=>{ if(/rest\/v1\/rpc|rest\/v1\//.test(r.url())&&r.request().method()==='POST') ev.push(r.status()+' '+r.url().replace(/^.*v1\//,'')+' '+((await r.text().catch(()=>''))||'').slice(0,250)); });
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1500);
 log(JSON.stringify((await L.btns(page)).filter(x=>/cancel|Keep/i.test(x))));
 let b=page.getByRole('button',{name:'Confirm cancel class'}); if(!(await b.count())){ await page.getByRole('button',{name:'Cancel class Tile Batch at 15:40'}).click(); await page.waitForTimeout(1000); }
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Fictional QA test cancel'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(4500);
 log(ev.join('\n')); log((await L.text(page,2500)).split('\n').filter(l=>/cancel/i.test(l)).slice(0,5).join(' / ')); }
