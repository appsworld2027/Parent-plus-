export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); const t0=Date.now(); await L.menu(page,'Support and safety'); await page.getByText('Fictional cap probe',{exact:false}).first().waitFor({timeout:30000}); out('support-100-open-ready-ms',Date.now()-t0);
  const n=await page.getByText(/Fictional cap probe \d+ Q52/).count(); out('cases-rendered',n); out('hscroll',await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth)); await L.cshot(page,'sc-100-cases');
  const t1=Date.now(); await page.getByLabel('Case summary',{exact:true}).fill('Fictional call 9000052077 about pickup'); await page.getByRole('button',{name:'Open a case',exact:true}).click(); await page.waitForTimeout(2500); out('phone-in-summary-result',sw(await L.text(page,1800)).slice(0,330)+' ms='+(Date.now()-t1)); await L.cshot(page,'sc-phone');
}
