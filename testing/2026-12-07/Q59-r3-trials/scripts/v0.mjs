import fs from 'node:fs';
export default async function({L,log,newCtx}){
  const url=fs.readFileSync(L.CR+'pageurl.txt','utf8').trim(); const {browser,page}=await newCtx({size:[390,844]}); page.setDefaultTimeout(30000);
  await page.goto(url,{waitUntil:'domcontentloaded'}); await page.waitForTimeout(6000);
  log((await L.text(page,2500)).replace(/\n+/g,' | ')); log((await page.locator('button,[role=button],[role=radio],input,textarea,select').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,50)))).join(' | '));
  await L.shot(page,'explore','visitor-page'); await browser.close();
}
