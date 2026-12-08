export default async function({S,L,log,q}){ const page=S.coach.page;
 await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500); const bk=page.getByRole('button',{name:/Back to (students|batches)/}); if(await bk.count()) await bk.first().click().catch(()=>{});
 await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{}); await page.waitForTimeout(1000);
 await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(800);
 await page.getByLabel('Batch name',{exact:true}).fill('Empty Batch Q62'); await page.getByLabel('Room or location',{exact:true}).fill('Studio C'); await page.getByLabel('Monthly fee (₹)',{exact:true}).fill('500'); await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3000); log((await L.text(page,400)).replace(/\n+/g,' | ').slice(60,200)); }
