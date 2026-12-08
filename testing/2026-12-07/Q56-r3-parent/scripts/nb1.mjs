export default async function({parent:page,L,log}){
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Parent Home',exact:true}).click(); await page.waitForTimeout(5000);
  const t=await L.text(page,6000); const banner=(t.match(/\d+ new updates? from your coach/)||['none'])[0]; log('banner: '+banner+' | "N updates from your coaches": '+(t.match(/\d+ updates? from your coaches/)||['none'])[0]);
  await L.shot(page,'parent-notification-badge-X-021','01-three-updates');
  await page.getByRole('button',{name:'Mark as read'}).click(); await page.waitForTimeout(3000); const t2=await L.text(page,6000); log('after Mark as read: banner='+(t2.match(/\d+ new updates? from your coach/)||['none'])[0]); await L.shot(page,'parent-notification-badge-X-021','02-after-mark-read');
  await page.reload({waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Parent Home',exact:true}).waitFor({timeout:40000}); await page.waitForTimeout(5000); const t3=await L.text(page,6000); log('after reload: banner='+(t3.match(/\d+ new updates? from your coach/)||['none'])[0]+' updates='+(t3.match(/\d+ updates? from your coaches/)||['none'])[0]); await L.shot(page,'parent-notification-badge-X-021','03-after-reload');
}
