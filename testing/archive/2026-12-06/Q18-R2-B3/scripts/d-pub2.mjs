export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click(); await page.waitForTimeout(400);
 await page.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await page.waitForTimeout(5000);
 const t=await L.texts(page,8000); const i=t.indexOf('Who should receive'); log(t.slice(0,250),'...',t.slice(i,i+800)); await L.shot(page,'Q42-obs','01-shared'); log(JSON.stringify(page.__log.failed.slice(-3)));}
