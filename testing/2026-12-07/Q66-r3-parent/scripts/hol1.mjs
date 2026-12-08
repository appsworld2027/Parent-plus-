export default async function({page,L,log,q}){
  const id='repeating-classes-SC-010';
  { const b=page.getByRole('button',{name:'Back to classes',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Mon, 14 Dec',exact:true}).click(); await page.waitForTimeout(2000);
  await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(2500);
  const t=await L.text(page,5000); log('HOLIDAYS PANEL: '+t.split('\n').filter(l=>/Cancel classes on|holiday|days off|Nothing is cancelled|Note to families|Plan|Save|Mark|Your holidays/i.test(l)).join(' | '));
  await page.getByText('Cancel classes on',{exact:false}).first().scrollIntoViewIfNeeded(); await L.shotFull(page,id,'01-holidays-panel-two-jobs'); log(JSON.stringify((await L.buttons(page)).filter(b=>/holiday|Add|Save|Mark|day/i.test(b))));
}
