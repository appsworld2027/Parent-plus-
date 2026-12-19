export default async function({browser,L,log}){
  const ctx=await browser.newContext({viewport:{width:390,height:844}}); const page=await ctx.newPage();
  const js=[]; page.on('response',async r=>{ if(/\.js(\?|$)/.test(r.url())&&r.url().includes('vercel.app')){ try{ js.push(await r.text()); }catch{} } });
  const reqs=[]; page.on('request',r=>{ if(/auth\/v1\/signup/.test(r.url())) reqs.push(1); });
  for (const path of ['/','/coach/signup','/parent','/parent/signup']) {
    await page.goto(L.BASE+path,{waitUntil:'networkidle'}); await page.waitForTimeout(1500);
    const t=await L.text(page,2500); log('== '+path+' coding partner present: '+/coding partner/i.test(t)); log(t.split('\n').slice(0,14).join(' | '));
    log('SHOT '+await L.shot(page,'QA-DEF-2003','auth'+path.replace(/\//g,'_')));
  }
  const links=await page.evaluate(()=>[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent).map(e=>e.innerText.trim()).filter(Boolean)); log(JSON.stringify(links));
  // Forgot/recover
  await page.goto(L.BASE+'/',{waitUntil:'networkidle'});
  const f=page.getByText(/Forgot/i).first(); if(await f.count()){ await f.click(); await page.waitForTimeout(1500); const t=await L.text(page,1500); log('== recover screen: '+t.split('\n').slice(0,14).join(' | ')+' | coding partner: '+/coding partner/i.test(t)); log('SHOT '+await L.shot(page,'QA-DEF-2003','recover')); }
  await page.waitForTimeout(1000);
  log('bundles scanned '+js.length+'; any bundle contains "coding partner": '+js.some(s=>/coding partner/i.test(s)));
}
