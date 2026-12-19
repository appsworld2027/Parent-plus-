export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page);
  await page.route('**/rest/v1/support_cases**',r=>r.request().method()==='GET'?r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}):r.continue());
  await L.menu(page,'Support and safety'); await page.waitForTimeout(3500); let t=sw(await L.text(page,2500)); out('sc-load-fail',t.slice(t.indexOf('Support and safety cases'),t.indexOf('Support and safety cases')+260)+' | boom='+/boom/.test(t)); out('try-again',await page.getByRole('button',{name:'Try again'}).count()); out('report-btn-when-cases-fail',await page.getByRole('button',{name:'Prepare report',exact:true}).count()); await L.cshot(page,'sc-load-fail');
  await page.unroute('**/rest/v1/support_cases**');
  await page.route('**/rest/v1/rpc/open_support_case**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom stack"}'}));
  await page.getByRole('button',{name:'Try again'}).first().click().catch(()=>{}); await page.waitForTimeout(2500);
  await page.getByLabel('Case summary',{exact:true}).fill('Fictional save-fail case Q52'); await page.getByRole('button',{name:'Open a case',exact:true}).click(); await page.waitForTimeout(3000); t=sw(await L.text(page,2500)); out('sc-save-fail',(t.match(/Could not save[^|]*/)||['?'])[0]+' | boom='+/boom|stack/.test(t)+' | summary kept='+await page.getByLabel('Case summary',{exact:true}).inputValue()); await L.cshot(page,'sc-save-fail'); await page.unroute('**/rest/v1/rpc/open_support_case**');
  let n=0; page.on('request',q=>{ if(/rpc\/open_support_case/.test(q.url())) n++; }); await page.getByRole('button',{name:'Open a case',exact:true}).dblclick(); await page.waitForTimeout(3500); out('sc-dbl-open-requests',n);
}
