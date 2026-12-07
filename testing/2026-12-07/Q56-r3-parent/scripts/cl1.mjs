export default async function({coach:page,L,log}){
  await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Students'}).waitFor({timeout:40000});
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1500); log(JSON.stringify((await L.buttons(page)).filter(b=>b.length>0)).slice(0,900));
}
