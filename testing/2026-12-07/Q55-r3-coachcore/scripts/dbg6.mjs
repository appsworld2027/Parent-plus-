const {sess,tab}=await import('./s.mjs?'+Date.now()); const {openClass}=await import('./cm.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await openClass(page); await page.getByRole('button',{name:'Write feedback for this class'}).click(); await page.waitForTimeout(6000);
  log((await L.text(page,3500)).split('\n').slice(4,40).join('|')); log(JSON.stringify(await L.buttons(page)).slice(0,1000));}
