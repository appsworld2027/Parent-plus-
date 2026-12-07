export default async function({coach:page,L,log,q}){
  await page.getByRole('button',{name:'Review and share to Parent'}).first().click(); await page.waitForTimeout(2000);
  await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click();
  await page.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await page.waitForTimeout(4000);
  log((await L.lines(page,/shared|saved|could not|held|approved/i,9000)).slice(0,6).join(' | '));
}
