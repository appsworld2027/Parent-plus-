export default async function({page,L,log}){
  const ID='QA-DEF-2505'; let k=0; const T0=Date.now();
  await page.route('**/rest/v1/support_cases?**', r=>{ k++; return r.fulfill({status:503,contentType:'application/json',body:'{"message":"QA forced"}'}); });
  await page.getByRole('button',{name:'Menu',exact:true}).click(); await page.waitForTimeout(500); await page.getByText('Support and safety',{exact:true}).first().click();
  for(let i=0;i<8;i++){ await page.waitForTimeout(4000); const t=await L.text(page,3000); log(`+${Math.round((Date.now()-T0)/1000)}s req=${k} loading=${/Loading…|Loading\.\.\./.test(t)} couldNotLoad=${/Cases could not be loaded/.test(t)} tryAgain=${await page.getByRole('button',{name:'Try again'}).count()}`); }
  await L.shot(page,ID,'10-forced-503-32s');
  await page.unroute('**/rest/v1/support_cases?**');
  const ta=page.getByRole('button',{name:'Try again'}); if(await ta.count()){ await ta.click(); await page.waitForTimeout(3500); }
  const t=await L.text(page,3000); log(`after unroute: couldNotLoad=${/Cases could not be loaded/.test(t)} tryAgain=${await page.getByRole('button',{name:'Try again'}).count()} noOpen=${/No open cases\./.test(t)}`);
  await L.shot(page,ID,'11-recovered');
}
