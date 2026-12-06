// QA-DEF-1902: Speak feedback > Type instead stays in Speak and splits per child.
export default async function({page,L,log}){
  const ID='QA-DEF-1902';
  await L.openSpeakFor(page,'Clay Juniors');
  await page.getByLabel('Type instead').first().click(); await page.waitForTimeout(1500);
  await L.shot(page,ID,'01-after-type-instead'); log('AFTER TYPE INSTEAD\n'+await L.text(page,1500));
  const ta=page.getByLabel('What you want to say'); log('typing box count '+await ta.count());
  await ta.fill('Ria Sen read two pages today. Aarav Test drew a careful map. Somebody Else did well.');
  await page.getByRole('button',{name:'Make drafts'}).click();
  for(let i=0;i<60&&/Making drafts/.test(await L.text(page,3000));i++) await page.waitForTimeout(1500); await page.waitForTimeout(1500);
  await L.shot(page,ID,'02-review'); log('REVIEW\n'+await L.text(page,3500));
}
