export default async function({coach:page,log}){
  for (const t of ['Schedule','Today','Menu']) { await page.getByRole('tab',{name:t,exact:true}).click({timeout:5000}).catch(e=>log('no tab '+t)); await page.waitForTimeout(1500);
    log(t+' where count '+await page.getByLabel('Where or what').count()+' addslot '+await page.getByText('Add your own slot').count()); }
}
