export default async function({page,L,log,q}){
  await page.getByRole('button',{name:'Reopen saved attendance'}).click(); await page.waitForTimeout(2500);
  log((await L.text(page,3500)).split('\n').filter(l=>/Correct|reason|Reason|saved|Reopen/i.test(l)).join(' | ')); log(JSON.stringify((await L.buttons(page)).slice(0,30)));
}
