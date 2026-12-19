const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const {page}=await sess(env,'coach');
  await tab(page,'Post'); await page.waitForTimeout(5000);
  await page.getByRole('button',{name:'Open recorded observation'}).first().click(); await page.waitForTimeout(4000);
  const t0=Date.now(); await page.getByRole('button',{name:'Review and share to Parent'}).click();
  await page.getByText(/Review|recipient|Approve|audience/i).first().waitFor({timeout:20000}).catch(()=>{});
  await page.waitForTimeout(8000); log('waited ms '+(Date.now()-t0));
  log((await L.text(page,8000)).split('\n').slice(-60).join('|')); log(JSON.stringify((await L.buttons(page)).filter(x=>!/^(Today|Schedule|Post|Students|Fees|Menu|Go back)/.test(x))).slice(-900));
  await L.shot(page,'dbg','review-panel');
}
