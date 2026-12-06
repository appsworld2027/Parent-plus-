export async function openBatch(page,name='Clay Juniors'){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('button',{name:'Open batch '+name}).click(); await page.waitForTimeout(2500);
}
