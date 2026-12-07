export default async function({parent:page,L,log,q}){
  log(JSON.stringify((await L.buttons(page)).filter(b=>/date|attendance|class/i.test(b))));
  const inputs=await page.locator('input').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>[e.type,e.getAttribute('aria-label'),e.value,e.placeholder].join('|')));
  log(JSON.stringify(inputs));
}
