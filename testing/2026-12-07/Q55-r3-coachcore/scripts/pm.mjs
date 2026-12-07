const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'parent');
  await tab(page,'Parent Explore'); await page.getByRole('button',{name:/Media permissions for/}).click(); await page.waitForTimeout(2500);
  log((await L.text(page,3000)).split('\n').slice(5,40).join('|')); log(JSON.stringify(await L.buttons(page)).slice(0,1200)); await L.shot(page,'dbg','parent-media');
}
