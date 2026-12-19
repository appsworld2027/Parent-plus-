export default async function({coach:page,L,log,q}){
  await page.getByRole('button',{name:'Review and share to Parent'}).first().click(); await page.waitForTimeout(3000);
  log((await L.text(page,4500)).split('Share to Parent')[1]?.slice(0,1500)); log(JSON.stringify(await L.buttons(page)));await L.shot(page,'setup','review');
}
