export default async function({getPage,L,log}){ const page=await getPage('coachb');
 for(const t of ['Today','Post','Fees']){ await page.getByRole('tab',{name:t,exact:true}).click(); await page.waitForTimeout(2500);
  log('=== '+t+'\n'+(await L.text(page,2200)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); await L.shot(page,'ex1',t); }
 await page.getByRole('button',{name:/^Menu/}).first().click().catch(()=>{}); await page.waitForTimeout(1200);
 log('=== MENU\n'+(await L.text(page,2500)).replace(/\n+/g,' | ')); await L.shot(page,'ex1','menu');
}
