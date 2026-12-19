import {openAtt} from './hh.mjs';
export default async function({page,L,log}){
  const P='coach-plus-class-share-'; const con=[]; page.on('console',m=>con.push(m.type()+': '+m.text())); page.on('pageerror',e=>con.push('pageerror '+e));
  const RX=/rest\/v1\/observation(s|_recipients)/;
  // SC-010
  await page.route(/rest\/v1\/observation(s|_recipients)\?/,r=>r.request().method()==='GET'?r.fulfill({status:500,contentType:'application/json',body:'{"message":"QA fault"}'}):r.continue());
  await openAtt(page,L); await page.waitForTimeout(3000); const t=await page.getByTestId('class-close-kit').innerText(); log('SC-010 msg='+/Could not pick children/.test(t));
  await page.getByText(/Could not pick children/).scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-010','01-lookup-fails'); await L.shot(page,P+'X-028','01-lookup-failure-kit');
  await page.getByRole('button',{name:'Draft update',exact:true}).click(); await page.waitForTimeout(600); log('SC-010 draft works: '+(await page.getByLabel('Class update text').inputValue()).slice(0,50));
  await L.shot(page,P+'SC-010','02-group-update-works'); await page.unroute(/rest\/v1\/observation(s|_recipients)\?/);
  // SC-020
  await openAtt(page,L); await page.getByTestId('notice-row').first().waitFor({timeout:20000});
  await page.getByRole('button',{name:'Aarav: Joined in'}).click(); await page.getByRole('button',{name:'Aarav: Focused well'}).click();
  let fail=true; await page.route(/rest\/v1\/observations/,r=>(fail&&r.request().method()!=='GET')?r.fulfill({status:500,contentType:'application/json',body:'{"message":"QA fault"}'}):r.continue());
  await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000);
  log('SC-020 fail msg: '+(await page.getByText(/could not be saved/).allInnerTexts()).join('/')+' kept='+await page.getByRole('button',{name:'Aarav: Joined in'}).getAttribute('aria-pressed'));
  await page.getByText(/could not be saved/).scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-020','01-fail-keeps-taps'); await L.shot(page,P+'X-028','02-save-failure-reference');
  fail=false; await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000); log('SC-020 retry: '+(await page.getByText(/private note/).allInnerTexts()).join('/'));
  await page.getByText(/private note/).first().scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-020','02-retry-saved'); await page.unroute(/rest\/v1\/observations/);
  // SC-022 lost response: server saves, client sees failure; retry same taps
  await page.getByRole('button',{name:'Kiara: Helped a friend'}).click(); let lose=true;
  await page.route(/rest\/v1\/observations/,async r=>{ if(lose&&r.request().method()!=='GET'){ await r.fetch(); return r.abort('failed'); } r.continue(); });
  await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000); log('SC-022 after lost: '+(await page.getByText(/could not be saved|private note/).allInnerTexts()).join('/'));
  await L.shot(page,P+'SC-022','01-lost-response'); await L.shot(page,P+'X-013','01-lost-response'); lose=false; await page.getByRole('button',{name:'Save notes'}).click(); await page.waitForTimeout(4000); log('SC-022 retry: '+(await page.getByText(/private note|could not/).allInnerTexts()).join('/'));
  await page.getByText(/private note/).first().scrollIntoViewIfNeeded(); await L.shot(page,P+'SC-022','02-retry'); await L.shot(page,P+'X-013','02-retry'); await page.unroute(/rest\/v1\/observations/);
  const blob=con.join('\n'); log('console lines '+con.length+' leaks: names='+/Aarav|Kiara|Focused well|Helped a friend/.test(blob)+' jwt='+/eyJ[A-Za-z0-9_-]{20,}/.test(blob)); require_fs(blob);
  function require_fs(b){ } 
  await L.shot(page,P+'X-028','03-done'); 
  const fs=await import('node:fs'); fs.writeFileSync(L.DIR+'logs/console-n1b.txt',con.map(x=>x.replace(/eyJ[A-Za-z0-9_-]{20,}/g,'[jwt]')).join('\n'));
}
