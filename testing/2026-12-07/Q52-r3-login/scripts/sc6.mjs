export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Support and safety'); await page.waitForTimeout(1500);
  await page.getByLabel('Case summary',{exact:true}).fill('Fictional call 9000052077 about pickup Q52'); await page.getByRole('button',{name:'Open a case',exact:true}).click(); await page.waitForTimeout(3000);
  const t=sw(await L.text(page,3000)); out('phone-summary-result',(t.match(/Case added\.|Could not[^|]*|Remove[^|]*|phone[^|]*/g)||['?']).join(' / ')+' || listed: '+(t.match(/other: Fictional call[^|]*/)||t.match(/[^|]*9000052077[^|]*/)||['not listed'])[0]); await L.cshot(page,'sc-phone2');
}
