import {openClass} from './h.mjs';
export default async function({page,L,log}){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(4000);
  log((await L.text(page,6000)).replace(/\n+/g,' | ').slice(0,1800));
  await L.shot(page,'setup','08-today-with-class');
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  log('SCHED '+(await L.text(page,1500)).replace(/\n+/g,' | ')); log('btn '+(await page.locator('button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)))).join(' ; '));
}
