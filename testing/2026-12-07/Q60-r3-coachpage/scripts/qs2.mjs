export default async function({page,L,log}){
  const nm=page.getByLabel('Class name',{exact:true}), tm=page.getByLabel('Start time today (24-hour)',{exact:true}), ch=page.getByLabel('First names, one per line',{exact:true});
  // X-024: roster load fails
  await page.route(/rest\/v1\/(students|batches)/,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"outage"}'}));
  await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(6000);
  let t=await L.text(page,5000); log('X-024 form shown='+/Start with one class/.test(t)+' errorWords='+(t.match(/could not|try again|Retry|failed/gi)||[]).join(',')); log('X-024 today text: '+t.replace(/\n+/g,' | ').slice(0,700)); await L.shot(page,'quick-start-safety-card-X-024','01-roster-503');
  await page.unroute(/rest\/v1\/(students|batches)/);
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(3000);
  // SC-009: first save fails
  const urls=[]; let fail=true;
  await page.route(/rest\/v1\/batches|rpc\//,async r=>{ if(r.request().method()==='POST'){ urls.push(r.request().url().replace(/^https:\/\/[^/]+/,'')); if(fail) return r.fulfill({status:500,contentType:'application/json',body:'{"message":"fault by QA"}'}); } r.continue(); });
  await nm.fill('q60 Test Clay Batch'); await tm.fill('16:30'); await ch.fill('Ria\nAarav\nKiara');
  await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(3500);
  log('SC-009 after fail: '+(await page.locator('[role=alert]').allInnerTexts()).join(' / ')+' urls='+urls.join(','));
  await L.shot(page,'quick-start-safety-card-SC-009','01-first-save-fails');
  // SC-019: leave Today and return
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1500);
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500);
  const vals=[await nm.inputValue().catch(()=>'-'),await tm.inputValue().catch(()=>'-'),(await ch.inputValue().catch(()=>'-')).replace(/\n/g,'/')];
  log('SC-019 after leave/return values='+JSON.stringify(vals)); await nm.scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'quick-start-safety-card-SC-019','01-form-kept-after-return');
  fail=false; await page.getByRole('button',{name:'Create my class'}).click(); await page.waitForTimeout(6000);
  log('SC-009 retry: '+(await L.text(page,1500)).replace(/\n+/g,' | ').slice(0,600)); await L.shot(page,'quick-start-safety-card-SC-009','02-retry-success');
  await page.unroute(/rest\/v1\/batches|rpc\//);
}
