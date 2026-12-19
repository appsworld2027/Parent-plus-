const imp=f=>import(new URL('./'+f+'?t='+Date.now(),import.meta.url));
export default async function(S,log,[run]){
  if(!S.pages.owner) await (await imp('d-setup.mjs')).default(S,log,[run]); else await (await imp('d-quick.mjs')).default(S,log);
  const L=S.L,page=S.pages.owner.page; await L.home(page);
  await page.getByRole('tab',{name:/Students/}).click(); await L.settle(page); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Add a student'}).click(); await page.waitForTimeout(2000);
  await (await imp('d-addmeera.mjs')).default(S,log);
  const c=(await imp('d-classes.mjs')).default;
  await c(S,log,['07:00']); await c(S,log,['09:00','create']); await c(S,log,['11:00','create']); await c(S,log,['13:00','create']);
  await (await imp('d-parent.mjs')).default(S,log,[run]).catch(e=>log('parent step',String(e).slice(0,200)));
  await (await imp('d-obs.mjs')).default(S,log,['Ria mixed blue and yellow to make green and painted a leaf.']);
  await (await imp('d-obs.mjs')).default(S,log,['Ria held the brush with a steady grip & drew a long line! 🎨 Next we try circles.']);
  log('REBUILD DONE');
}
