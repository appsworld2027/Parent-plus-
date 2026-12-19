// QA-DEF-1902: Speak feedback > Type instead.
export default async function({page,L,log}){
  const ID='QA-DEF-1902';
  await L.openSpeakFor(page,'Clay Juniors');
  await L.shot(page,ID,'01-speak-screen');
  log('SPEAK\n'+await L.text(page,2500));
  const ti=page.getByText('Type instead',{exact:true}).first(); log('type instead count', await ti.count());
  await ti.click(); await page.waitForTimeout(2500);
  await L.shot(page,ID,'02-after-type-instead');
  log('AFTER\n'+await L.text(page,3500));
}
