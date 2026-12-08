export default async function({page,L,log}){
  const ID='QA-DEF-2505'; let k=0;
  await page.route('**/rest/v1/support_cases?**', r=>{ k++; return k===1? r.abort('aborted') : r.continue(); });
  await page.getByRole('button',{name:'Menu',exact:true}).click(); await page.waitForTimeout(500); await page.getByText('Support and safety',{exact:true}).first().click(); await page.waitForTimeout(4000);
  let t=await L.text(page,3000); log(`first request aborted (forced): requests=${k} couldNotLoad=${/Cases could not be loaded/.test(t)} tryAgain=${await page.getByRole('button',{name:'Try again'}).count()} noOpen=${/No open cases\./.test(t)}`);
  await L.shot(page,ID,'07-forced-abort-once');
  await page.unroute('**/rest/v1/support_cases?**'); await page.route('**/rest/v1/support_cases?**', r=>r.fulfill({status:503,body:'{"message":"QA forced"}'}));
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Menu',exact:true}).click(); await page.waitForTimeout(500); await page.getByText('Support and safety',{exact:true}).first().click(); await page.waitForTimeout(4000);
  t=await L.text(page,3000); log(`forced 503: couldNotLoad=${/Cases could not be loaded/.test(t)} tryAgain=${await page.getByRole('button',{name:'Try again'}).count()}`);
  await L.shot(page,ID,'08-forced-503');
  await page.unroute('**/rest/v1/support_cases?**');
  if(await page.getByRole('button',{name:'Try again'}).count()){ await page.getByRole('button',{name:'Try again'}).click(); await page.waitForTimeout(3000); }
  t=await L.text(page,3000); log(`after Try again: couldNotLoad=${/Cases could not be loaded/.test(t)} tryAgain=${await page.getByRole('button',{name:'Try again'}).count()} noOpen=${/No open cases\./.test(t)}`);
  await L.shot(page,ID,'09-after-try-again');
}
