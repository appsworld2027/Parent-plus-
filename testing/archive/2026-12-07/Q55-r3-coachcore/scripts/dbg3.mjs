const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Schedule'); await page.waitForTimeout(2000); log(JSON.stringify((await L.buttons(page)).filter(x=>/Juniors/.test(x))));}
