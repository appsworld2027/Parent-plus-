export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Prepare December 2026 report',exact:true}).click(); await page.waitForTimeout(6000);
  const t=await L.text(page,7000); const i=t.indexOf('December 2026'); log(t.slice(i,i+2500).replace(/\n/g,' | ')); log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees)$/.test(x)).slice(-25))); await L.shot(page,'setup','monthly-report');
  // menu entries
}
