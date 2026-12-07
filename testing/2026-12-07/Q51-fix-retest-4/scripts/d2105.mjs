// QA-DEF-2105 (Parent): offline send shows the offline copy, keeps the text; back online one copy is stored.
export default async function({page,ctx,L,log}){
  const ID='QA-DEF-2105'; const OFF='You are offline. Your message is kept; nothing was sent. Try again when online.';
  await page.waitForTimeout(3000);
  const box=page.getByLabel('Message',{exact:true}).first(); await box.scrollIntoViewIfNeeded(); await box.fill('Q51 offline attempt');
  await ctx.setOffline(true);
  await page.getByRole('button',{name:'Send message',exact:true}).first().click(); await page.waitForTimeout(4000);
  const t=await L.text(page,9000);
  log(`offline send: keptText=${(await box.inputValue())==='Q51 offline attempt'} offlineCopy=${t.includes(OFF)} oldCopy=${/may be blocked, the connection ended/.test(t)} alerts=${(await page.getByRole('alert').allInnerTexts()).join(' / ').slice(0,250)}`);
  await L.shot(page,ID,'01-offline-send');
  await ctx.setOffline(false); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Send message',exact:true}).first().click(); await page.waitForTimeout(5000);
  log('back online: copies on screen='+((await L.text(page,20000)).split('Q51 offline attempt').length-1)+' box="'+(await box.inputValue())+'"');
  await L.shot(page,ID,'02-online-retry');
}
