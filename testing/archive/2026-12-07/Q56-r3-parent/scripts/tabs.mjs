export default async function({parent:page,L,log,q}){
  for(const n of ['Schedule','Receipts','Updates']){ await page.getByText(n,{exact:true}).first().click(); await page.waitForTimeout(2000); const t=await L.text(page,3500); const a=t.indexOf('From coaches'); log('== '+n+': '+t.slice(a,a+500).replace(/\n+/g,' / ')); await page.getByText('From coaches').first().scrollIntoViewIfNeeded(); await L.shot(page,'survey','home-'+n); }
}
