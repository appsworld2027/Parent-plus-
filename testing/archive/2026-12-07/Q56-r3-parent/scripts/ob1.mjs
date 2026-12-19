export default async function({coach:page,L,log}){
  await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Post',exact:true}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2000);
  const start=page.getByRole('button',{name:'Start a new update'}); if(await start.count()) await start.click().catch(()=>{}); await page.waitForTimeout(800);
  await page.getByLabel('Feedback batch').selectOption({label:'Q56 Clay Juniors'}); await page.waitForTimeout(600);
  await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(500); await page.getByText('Aarav Q56 Test',{exact:true}).first().click();
  const ta=page.getByLabel('Observation text');
  for(const [l,n] of [['1',1],['10000',10000],['10001',10001]]){ await ta.fill('a'.repeat(n)); await page.waitForTimeout(500); const len=(await ta.inputValue()).length; const cnt=(await L.lines(page,/\/10,000 characters/i,6000))[0]; await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(3500); const msg=(await L.lines(page,/too long|10,000|saved|could not|characters/i,16000)).slice(0,3).join(' | ').slice(0,200); log(`${l}: value length ${len}; counter "${cnt}"; after save: ${msg}`); await ta.scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'parent-prd-trace-X-147',`obs-${l}`); }
}
