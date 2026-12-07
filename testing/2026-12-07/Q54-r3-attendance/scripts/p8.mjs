export default async function({getPage,L,log}){ const page=await getPage('parent'); await page.getByRole('button',{name:'Refresh family records'}).click().catch(()=>{}); await page.waitForTimeout(3000);
 await page.getByRole('tab',{name:/Parent Home|Home/}).first().click(); await page.waitForTimeout(3000);
 log((await L.text(page,3500)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); await L.shot(page,'p8','parent-home'); }
