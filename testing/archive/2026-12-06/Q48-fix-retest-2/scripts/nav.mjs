export async function openBatch(page,name='Clay Juniors'){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(2500);
  for(let i=0;i<4;i++){ if(await page.getByText('Announce to this class').count()) return; const b=page.getByRole('button',{name:'Open batch '+name}); if(await b.count()) await b.click({force:true}); await page.waitForTimeout(3000); }
}
