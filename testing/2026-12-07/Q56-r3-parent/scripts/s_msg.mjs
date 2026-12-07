export default async function({coach:page,L,log,q}){
  const txt=q.get('t')||'Q56 fictional coach message for Ria Q56 Test family.';
  await page.reload({waitUntil:'networkidle'}); await page.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:30000});
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'View profile for Ria Q56 Test',exact:true}).click(); await page.waitForTimeout(4000);
  const box=page.getByLabel('Message',{exact:true}); log('boxes '+await box.count());
  await box.first().fill(txt); await page.getByRole('button',{name:'Send message',exact:true}).first().click(); await page.waitForTimeout(3000);
  log((await L.lines(page,/Q56 fictional|sent|could not/i,20000)).slice(0,4).join(' | '));
}
