export default async function({page,L,log}){
  const {openBatch}=await import(new URL('./nav.mjs',import.meta.url)); await openBatch(page); await page.getByRole('button',{name:'Open batch Clay Juniors'}).click({force:true}).catch(e=>log('2nd click '+e.message.slice(0,80))); await page.waitForTimeout(2500);
  await page.waitForTimeout(3000);
  log('SHOT '+await L.shot(page,'dbg','x')); log((await L.text(page,1500)));
}
