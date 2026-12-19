export default async function({page,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); const LL=await import('./ll.mjs?v='+Date.now());
  await page.getByRole('button',{name:/^Menu/}).first().click().catch(()=>{}); await page.waitForTimeout(600); await page.getByText('Trials',{exact:true}).first().click(); await page.waitForTimeout(4000);
  log((await L.text(page,2500)).replace(/\n+/g,' | ').slice(80,1300)); log((await T.btns(page)).filter(b=>!/^(Today|Schedule|Post|Students|Fees)$/.test(b)).slice(0,24).join(' | '));
  await L.shot(page,'explore','inbox');
}
