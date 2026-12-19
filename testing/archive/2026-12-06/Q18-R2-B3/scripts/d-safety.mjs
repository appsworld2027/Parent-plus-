async function openRia(S,page,name='Ria Test'){ const L=S.L; await L.home(page); await page.getByRole('tab',{name:/Students/}).click(); await L.settle(page); await page.waitForTimeout(1200);
  await page.getByText(name,{exact:true}).first().click(); await page.waitForTimeout(3500); await L.settle(page); }
const seg=async(S,page)=>{const t=await S.L.texts(page,12000); const i=t.indexOf('Safety and health note'); return t.slice(i,i+260)};
export {openRia};
export default async function(S,log){ const L=S.L,page=S.pages.owner.page; const box=()=>page.getByLabel('Safety and health note');
  const net=[]; page.on('response',async r=>{ if(/safety/i.test(r.url())) net.push(r.status()+' '+r.request().method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,70)); });
  await openRia(S,page); log('LOADED',await seg(S,page)); await L.shot(page,'safety-notes-X-001','01-profile');
  // 501 chars
  await box().fill('x'.repeat(501)); log('VAL501',await box().inputValue().then(v=>v.length)); await page.getByRole('button',{name:'Save safety note'}).click(); await page.waitForTimeout(3000);
  log('AFTER501',await seg(S,page)); await L.shot(page,'safety-notes-X-003','01-501-chars');
  await box().fill('   '); log('BLANK disabled',await page.getByRole('button',{name:'Save safety note'}).isDisabled(),await seg(S,page));
  // 500 accepted with Hindi + spaces
  const note500=('  Peanut allergy. मूंगफली से एलर्जी. Inhaler in blue bag. ').padEnd(500,'.');
  await box().fill(note500.slice(0,500)); net.length=0;
  // double click
  await page.getByRole('button',{name:'Save safety note'}).dblclick(); await page.waitForTimeout(600); log('DURING',await seg(S,page)); await page.waitForTimeout(3500);
  log('AFTER500',await seg(S,page),'NET',JSON.stringify(net)); await L.shot(page,'safety-notes-X-012','01-after-double-click-500');
  // reload
  await openRia(S,page); log('RELOAD',(await box().inputValue()).slice(0,60),(await box().inputValue()).length); await L.shot(page,'safety-notes-X-010','01-after-reload');
  // offline save failure
  await box().fill('Asthma. Inhaler in red bag.'); await page.context().setOffline(true);
  await page.getByRole('button',{name:'Save safety note'}).click(); await page.waitForTimeout(4000); log('OFFLINE',await seg(S,page),'value',await box().inputValue()); await L.shot(page,'safety-notes-X-014','01-offline-save');
  await page.context().setOffline(false); await page.waitForTimeout(2000); net.length=0;
  await page.getByRole('button',{name:'Save safety note'}).click(); await page.waitForTimeout(4000); log('RETRY',await seg(S,page),'NET',JSON.stringify(net)); await L.shot(page,'safety-notes-X-014','02-retry-online');
  // server error injected on save
  await page.route(/safety/i, r=> r.request().method()==='POST' ? r.fulfill({status:500,body:'{"message":"injected"}'}) : r.continue());
  await box().fill('Asthma. Inhaler in green bag.'); await page.getByRole('button',{name:'Save safety note'}).click(); await page.waitForTimeout(3500); log('ERR500',await seg(S,page),'value',await box().inputValue()); await L.shot(page,'safety-notes-X-014','03-server-error');
  await page.unroute(/safety/i);
  // load failure
  await page.route(/safety/i, r=> r.fulfill({status:500,body:'{"message":"injected"}'}));
  await openRia(S,page); log('LOADFAIL',await seg(S,page)); await L.shot(page,'safety-notes-X-017','01-load-failure'); await page.unroute(/safety/i);
  await openRia(S,page); log('FINAL',await seg(S,page),(await box().inputValue()));
  log(JSON.stringify(page.__log).slice(0,1500));
}
