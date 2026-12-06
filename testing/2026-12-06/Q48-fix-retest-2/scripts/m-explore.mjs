export default async function({page,L,log}){
  log(await L.text(page,800));
  const btns=await page.evaluate(()=>[...document.querySelectorAll('button,[role=tab],a')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,40)));
  log(JSON.stringify(btns));
}
