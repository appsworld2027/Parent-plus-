export default async function({coach:page,log}){
  const t0=Date.now(); log('testid count '+await page.getByTestId('add-own-slot').count()+' '+(Date.now()-t0)+'ms');
  log('labels '+await page.getByLabel('Where or what').count());
  log('url '+page.url()+' dialogs-listeners '+page.listenerCount?.('dialog'));
}
