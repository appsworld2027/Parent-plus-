export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(4000);
  const t=await L.text(page,9000); const i=t.indexOf('Parent'); log(t.slice(i,i+1200)); await L.shot(page,'q51-setup','approve-state');
}
