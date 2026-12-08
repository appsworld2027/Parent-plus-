export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(2000);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
  await page.getByRole('button',{name:'View profile for Ria Test',exact:true}).click(); await page.waitForTimeout(4000);
  const box=page.getByLabel('Message',{exact:true}); log('message boxes: '+await box.count());
  if(await box.count()){ await box.first().fill('Q51 fictional coach message for Ria Test family.'); await page.getByRole('button',{name:'Send message',exact:true}).first().click(); await page.waitForTimeout(3000); log((await L.lines(page,/Q51 fictional coach message|sent|could not/i,20000)).slice(0,3).join(' | ')); }
}
