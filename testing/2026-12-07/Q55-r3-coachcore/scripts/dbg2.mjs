const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'parent');
  await page.waitForTimeout(2000); log((await L.text(page,2500)));
  await tab(page,'Parent Explore'); log('---'); log((await L.text(page,2500))); await L.shot(page,'dbg','parent');}
