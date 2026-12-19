export default async function({page,L,log,q}){
  await page.getByRole('button',{name:'Repeat a class weekly',exact:true}).click(); await page.waitForTimeout(1500);
  log(await L.text(page,6000).then(t=>t.slice(t.indexOf('Repeat a class weekly')).split('\n').slice(0,40).join(' | '))); log(JSON.stringify(await page.locator('input,select,button,[role=checkbox],[role=radio]').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>e.tagName+':'+(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)+(e.value?'='+e.value:'')+(e.getAttribute('aria-checked')?'['+e.getAttribute('aria-checked')+']':''))).then(a=>a.slice(28))));
}
