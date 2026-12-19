export default async function({page,L,log}){
  await L.menu(page,'Trials'); await page.waitForTimeout(3000);
  log(await L.text(page,3000)); log(JSON.stringify(await L.buttons(page)));
}
