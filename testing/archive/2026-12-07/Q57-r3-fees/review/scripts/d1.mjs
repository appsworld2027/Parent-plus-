export default async function({page,L,log}){
  const ins=page.locator('input:visible'); const n=await ins.count(); 
  const t=page.getByLabel('Rupees for the whole term'); await t.fill('1000');
  for(const m of ['1','2','3']){ await page.getByLabel(/Which month of the term/).fill(m); await page.waitForTimeout(500);
    log('month '+m+': '+(await L.lines(page,/child:|Second|First|₹/,3000)).filter(l=>/child|₹\d/.test(l)&&!/Rupees|fee in rupees/.test(l)).slice(0,4).join(' / ')); if(m==='1') await L.shot(page,'coach-plus-week-fees-unwell-X-053','R06-02-term-m1'); }
  await page.getByLabel(/Which month of the term/).fill('1'); await page.getByLabel(/Sibling discount/).last().fill('10'); await page.waitForTimeout(600);
  log('disc10: '+(await L.lines(page,/child/,3000)).join(' / ')); await L.shot(page,'coach-plus-week-fees-unwell-X-053','R06-03-term-disc');
  // per class
  await page.getByRole('button',{name:'Per class',exact:true}).click(); await page.waitForTimeout(500);
  log(JSON.stringify(await page.locator('input:visible').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||e.placeholder)+'|'+e.value))));
}
