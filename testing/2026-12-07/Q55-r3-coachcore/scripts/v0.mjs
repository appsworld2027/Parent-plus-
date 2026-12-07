const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Today'); await page.waitForTimeout(2000); await page.getByRole('button',{name:'Speak feedback'}).first().click(); await page.waitForTimeout(3000);
  log((await L.text(page,3000)).split('\n').slice(4,40).join('|')); log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))).slice(0,1200)); await L.shot(page,'dbg','speak');
}
