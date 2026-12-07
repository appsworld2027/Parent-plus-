export default async function({S,L,log,q}){ const page=S.coach.page;
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1500);
 await page.getByRole('button',{name:'Tue, 8 Dec',exact:true}).click(); await page.waitForTimeout(2500);
 await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(1500);
 log((await L.text(page,3500)).split('\n').slice(5).join(' | ')); log(JSON.stringify(await page.locator('input,textarea,select,button,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText).trim().slice(0,60)+(e.value?'='+e.value:'')))));
 await L.shot(page,'dbg','cancel-dialog');
}
