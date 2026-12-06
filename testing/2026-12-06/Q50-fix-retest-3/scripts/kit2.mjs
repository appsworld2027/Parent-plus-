export default async function({page,L,log}){
  await page.getByRole('button',{name:/Open attendance for Clay Juniors at 16:0/}).click(); await page.waitForTimeout(4000);
  const ta=page.getByLabel('Class update text');
  await ta.fill('x'); await page.waitForTimeout(300); await ta.fill(''); await page.waitForTimeout(600);
  const t=await L.text(page,6000); const i=t.indexOf('Class update for the group'); log('3602 [empty after clear] '+t.slice(i,i+300).replace(/\n/g,' | ')); await L.shot(page,'QA-DEF-3602','y-empty-after-clear');
  // initial empty with click on Preview (disabled)
  await page.getByRole('button',{name:'Preview update'}).click({force:true}).catch(()=>{}); await page.waitForTimeout(800);
  const t2=await L.text(page,6000); const j=t2.indexOf('Class update for the group'); log('3602 [after click on Preview while empty] '+t2.slice(j,j+300).replace(/\n/g,' | '));
}
