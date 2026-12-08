export default async function({S,L,log,q}){ const page=S.coach.page;
 await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(1500);
 log(await L.text(page,1200)); log(JSON.stringify(await L.buttons(page)));
 const b=page.getByRole('button',{name:/Create a batch|New batch|Add a batch/i}); if(await b.count()){ await b.first().click(); await page.waitForTimeout(1200); log('--- after'); log(JSON.stringify(await page.locator('input,textarea,select,button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder).trim().slice(0,50))))); }
}
