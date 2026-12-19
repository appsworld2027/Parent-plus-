export default async function({page,L,log,q}){
  await page.unroute(/rest\/v1\/rpc\/[a-z_]*void[a-z_]*/,globalThis.__h).catch(e=>log('unroute '+e)); await page.waitForTimeout(8000);
  log('before retry: '+(await L.text(page,900)).replace(/\n/g,' | ').slice(0,500));
  await page.getByRole('button',{name:'Retry pending fee save'}).click(); await page.waitForTimeout(7000);
  log('after retry: '+(await L.text(page,1500)).replace(/\n/g,' | ').slice(0,700)); await L.shot(page,'FIX-407','void-retry-result');
}
