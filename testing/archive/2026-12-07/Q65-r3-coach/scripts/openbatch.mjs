export default async function({page,L,log,q}){ { const b=page.getByRole('button',{name:/^Back to/}); if(await b.count()){ await b.first().click(); await page.waitForTimeout(1200);} }
 await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(2500);
 if(q.get('arch')){ const a=page.getByRole('button',{name:/Archived/}).first(); if(await a.count()){ await a.click(); await page.waitForTimeout(1500);} }
 await page.getByRole('button',{name:new RegExp(q.get('b'))}).first().click(); await page.waitForTimeout(3000); log(JSON.stringify((await L.buttons(page)).slice(0,30))); }
