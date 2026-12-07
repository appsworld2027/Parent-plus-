export default async function({coach:page,L,log,q}){
  await page.getByRole('button',{name:'Review and share to Parent'}).first().click(); await page.waitForTimeout(3000);
  log((await L.text(page,3000))); log(JSON.stringify(await L.buttons(page)));
}
