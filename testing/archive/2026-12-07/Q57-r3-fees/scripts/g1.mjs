export default async function({page,L,log}){
  for(const item of ['Reports','Packs, terms, camps']){
    await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500);
    await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1500);
    await page.getByText(item,{exact:true}).first().click(); await page.waitForTimeout(6000);
    log('## '+item+': '+(await L.text(page,5000)).replace(/\n/g,' | ').slice(0,1800)); await L.shot(page,'setup','menu-'+item.slice(0,5));
  }
}
