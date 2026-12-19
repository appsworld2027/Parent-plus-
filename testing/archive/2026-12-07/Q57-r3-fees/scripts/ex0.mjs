export default async function({page,L,log,typeLogin}){
  await typeLogin(page,'coach'); await page.waitForTimeout(6000);
  log(await L.text(page,1500));
  log(JSON.stringify(await L.buttons(page)));
  await L.shot(page,'setup','onb0');
}
