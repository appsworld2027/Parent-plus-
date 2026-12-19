export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); await page.waitForTimeout(500);
  const c=page.getByText('Coach space',{exact:true}).first(); log('count '+await c.count()); await c.scrollIntoViewIfNeeded(); await c.click(); await page.waitForTimeout(7000); const t=await L.text(page,500); log(sw(t.slice(0,300))); await L.cshot(page,'ai11-coach-space2');
  await page.getByText('Parent space',{exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(5000); log(sw((await L.text(page,200)))); await L.cshot(page,'ai11-back-parent');
}
