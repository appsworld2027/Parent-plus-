export default async function({S,L,log}){ const page=S.parent.page;
 await page.getByRole('button',{name:'Add my first child',exact:true}).click(); await page.waitForTimeout(1000);
 log(JSON.stringify(await page.locator('input,select,button,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||e.type).trim().slice(0,50)))));
}
