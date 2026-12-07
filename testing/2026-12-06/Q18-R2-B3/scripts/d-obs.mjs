export default async function(S,log,args){ const L=S.L,page=S.pages.owner.page; const texts=args.join(' ').split('||');
 for(const txt of texts){
 await L.home(page); await page.getByRole('tab',{name:/Post/}).click(); await L.settle(page); await page.waitForTimeout(1500);
 await page.getByLabel('Feedback batch').selectOption({label:'Q42 Art Sunday'}); await page.waitForTimeout(1500);
 await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(1200);
 log('AFTER ONE CHILD',(await L.texts(page,3000)).slice(300,1100));
 await page.getByText('Ria Test',{exact:true}).first().click(); await page.waitForTimeout(800);
 await page.getByLabel('Observation text').fill(txt); await page.getByText('Colour mixing',{exact:true}).click();
 await page.getByRole('button',{name:'Save feedback'}).click(); await page.waitForTimeout(5000);
 log('SAVED',(await L.texts(page,4000)).slice(200,1500)); 
 const rs=page.getByRole('button',{name:/Review and share/}); log('review btns',await rs.count());
 if(await rs.count()){ await rs.first().click(); await page.waitForTimeout(3000); log('REVIEW',(await L.texts(page,4000)).slice(200,1800)); await L.shot(page,'Q42-obs','review');
   await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click(); await page.waitForTimeout(400);
   const pub=page.getByRole('button',{name:'Share approved feedback to Parent'});
   if(await pub.count()){ await pub.first().click(); await page.waitForTimeout(5000); log('PUBLISHED',(await L.texts(page,4000)).slice(200,1500)); await L.shot(page,'Q42-obs','published'); } }
 }
 log(JSON.stringify(page.__log.failed.slice(-4))); }
