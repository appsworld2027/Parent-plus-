export default async function({S,L,log}){ const page=S.coach.page;
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(3000);
 log(await L.text(page,2500)); log(JSON.stringify(await L.buttons(page)));
 await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(1500);
 log('--- add form'); log(await L.text(page,3500)); log(JSON.stringify(await page.locator('input,textarea,select,button,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText).trim().slice(0,50)+(e.value?'='+e.value:'')))));
 await page.getByRole('button',{name:'Menu'}).first().click(); await page.waitForTimeout(1200); log('--- menu'); log((await L.text(page,3000)));
}
