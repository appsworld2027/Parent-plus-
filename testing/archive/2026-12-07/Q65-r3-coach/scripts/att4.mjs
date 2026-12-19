export default async function({page,L,log,q}){
  const row=page.locator('xpath=//*[normalize-space(text())="Dev Q65 Test"]/ancestor::*[.//*[normalize-space(text())="absent"]][1]'); await row.getByText('late',{exact:true}).first().click(); await page.waitForTimeout(1000);
  log((await L.text(page,3500)).split('\n').filter(l=>/Correct|reason|Reason|changed|correction/i.test(l)).join(' | ')); log(JSON.stringify((await L.buttons(page)).slice(0,30)));
}
