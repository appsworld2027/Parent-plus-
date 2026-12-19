export default async function({page,L,log,q}){
  const id='FIX-404'; await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2000);
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Post',exact:true}).waitFor({timeout:60000}); await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(4000); log('history: '+(await L.text(page,5000)).split('\n').filter(l=>/draft|recorded|Q65-/.test(l)).join(' | ')); await L.shot(page,id,'05b-history-after-refresh'); await page.getByRole('button',{name:'Open recorded observation'}).first().click(); await page.waitForTimeout(2500);
  const rb=page.getByRole('button',{name:/Review and share to Parent/}); await rb.first().click(); await page.waitForTimeout(5000);
  log((await L.text(page,3500)).replace(/\n/g,' | ').slice(0,1500)); log(JSON.stringify((await L.buttons(page)).slice(0,30))); await L.shot(page,id,'06-review-open');
}
