const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Post'); await page.waitForTimeout(6000); log((await L.text(page,3500)).split('\n').slice(4,70).join('|')); log(JSON.stringify(await L.buttons(page)).slice(0,1500)); await L.shot(page,'dbg','post');}
