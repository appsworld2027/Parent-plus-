const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Post'); await page.waitForTimeout(6000);
  log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))).slice(0,1200));
  log((await L.text(page,6000)).split('\n').slice(-40).join('|'));
}
