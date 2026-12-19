export default async function({coach:page,L,log,q}){
  const txt=q.get('t');
  await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Post',exact:true}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2500);
  const open=page.getByRole('button',{name:'Open recorded observation'}); log('recorded count '+await open.count());
  const texts=await page.locator('text=/rolled a smooth coil/').count(); log('smooth coil entries '+texts);
  await page.getByText(/rolled a smooth coil/).first().scrollIntoViewIfNeeded();
  // open the one containing the smooth coil text
  const card=page.locator('div',{hasText:/rolled a smooth coil/}).filter({has:open}).last(); await card.getByRole('button',{name:'Open recorded observation'}).first().click(); await page.waitForTimeout(2500);
  const ta=page.getByLabel('Observation text'); log('current text: '+(await ta.inputValue()).slice(0,80)); await ta.fill(txt);
  await page.getByRole('button',{name:'Save feedback changes'}).click(); await page.waitForTimeout(3500); log((await L.lines(page,/revision|saved|changes/i,9000)).slice(0,4).join(' | '));
  log(JSON.stringify((await L.buttons(page)).filter(b=>/review|share|withdraw|delete|remove|retract/i.test(b))));
}
