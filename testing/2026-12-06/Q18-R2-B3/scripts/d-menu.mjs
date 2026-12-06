export default async function(S,log,args){ const L=S.L,page=S.pages.owner.page; await L.home(page);
 await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1500); const m=await L.texts(page,5000); log('MENU',m); await L.shot(page,'coach-v3-menu-toast-Q42','00-menu-root');
 for(const row of args.join(' ').split('|').filter(Boolean)){
   await L.home(page); await page.getByText('☰',{exact:true}).first().click(); await page.waitForTimeout(1200);
   const t0=Date.now(); await page.getByText(row,{exact:true}).first().click(); await page.waitForTimeout(2500); await L.settle(page);
   log('ROW',row,Date.now()-t0+'ms',(await L.texts(page,2500)).slice(0,2500)); await L.shot(page,'coach-v3-menu-toast-Q42','row-'+row.replace(/\W+/g,'-'));
 }
 log(JSON.stringify(page.__log.failed.slice(-5))); }
