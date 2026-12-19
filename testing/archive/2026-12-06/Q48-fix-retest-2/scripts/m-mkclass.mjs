export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(4000);
  log(await L.text(page,1800));
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('button,[role=checkbox],[role=radio]')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,45)))));
}
