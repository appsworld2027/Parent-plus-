export default async function({page,L,log}){
  log(JSON.stringify(await L.buttons(page)));
  const conf=page.getByRole('button',{name:/^Confirm|Create 2|Yes/}).first(); log('conf '+await conf.innerText().catch(()=>'none'));
  await conf.click().catch(()=>{}); await page.waitForTimeout(6000);
  log((await L.text(page,700)).replace(/\n/g,' | '));
}
