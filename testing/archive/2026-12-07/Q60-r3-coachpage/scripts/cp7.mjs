import fs from 'node:fs'; import {BASE,openCP,fill,lines} from './cpl.mjs';
export default async function({page,L,log}){
  const P='coach-plus-coach-page-'; const con=[]; page.on('console',m=>con.push(m.type()+': '+m.text()));
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L); await page.waitForTimeout(2500);
  const msg=async()=>(await page.getByTestId('coach-page-message').allInnerTexts()).join('/');
  // X-051 edit away the word and save changes
  await page.getByLabel('Activity',{exact:true}).fill('q60 Clay Art'); await page.getByRole('button',{name:'Save changes'}).click(); await page.waitForTimeout(3500); log('edit-away msg='+await msg()); await L.shot(page,P+'X-051','02-edited-saved');
  // CP-12 save server error
  await page.getByLabel('Price note',{exact:true}).fill('Fictional 1600 per month');
  await page.route(/rpc\/save_coach_page/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"QA fault"}'}));
  await page.getByRole('button',{name:'Save changes'}).click(); await page.waitForTimeout(3500); log('CP-12 save500 msg='+await msg()+' price kept='+await page.getByLabel('Price note',{exact:true}).inputValue());
  await page.getByTestId('coach-page-message').scrollIntoViewIfNeeded(); for(const id of ['CP-12','X-044','X-033']) await L.shot(page,P+id,'01-save-500');
  await page.unroute(/rpc\/save_coach_page/);
  // X-032 session ended -> 401
  await page.route(/rpc\/save_coach_page/,r=>r.fulfill({status:401,contentType:'application/json',body:'{"message":"JWT expired","code":"PGRST301"}'}));
  await page.getByRole('button',{name:'Save changes'}).click(); await page.waitForTimeout(3500); log('X-032 401 msg='+await msg()+' url='+page.url()); await page.getByTestId('coach-page-message').scrollIntoViewIfNeeded(); await L.shot(page,P+'X-032','01-save-401'); await page.unroute(/rpc\/save_coach_page/);
  // X-031 lost response on save: server saves, client aborted, retry
  let lose=true; await page.route(/rpc\/save_coach_page/,async r=>{ if(lose){ await r.fetch(); return r.abort('failed'); } r.continue(); });
  await page.getByRole('button',{name:'Save changes'}).click(); await page.waitForTimeout(3500); log('X-031 lost msg='+await msg()); await L.shot(page,P+'X-031','01-lost-response');
  lose=false; await page.getByRole('button',{name:'Save changes'}).click(); await page.waitForTimeout(3500); log('X-031 retry msg='+await msg()); await L.shot(page,P+'X-031','02-retry'); await page.unroute(/rpc\/save_coach_page/);
  // publish/stop failures
  await page.route(/rpc\/unpublish_coach_page/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"QA fault"}'}));
  await page.getByRole('button',{name:'Stop sharing'}).click(); await page.waitForTimeout(3000); log('stop500 msg='+await msg()+' status='+await page.getByTestId('coach-page-status').innerText()); await L.shot(page,P+'CP-12','02-stop-500'); await page.unroute(/rpc\/unpublish_coach_page/);
  // X-033 read fails, X-034 loading
  await page.route(/rpc\/get_my_coach_page/,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"outage"}'}));
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'My Class Page'); await page.waitForTimeout(5000); const t=(await L.text(page,1500)).replace(/\n+/g,' | '); log('X-033 read503: '+t.slice(0,420)); await L.shot(page,P+'X-033','02-read-503'); await L.shot(page,P+'X-034','01-read-fails');
  await page.unroute(/rpc\/get_my_coach_page/);
  await page.route(/rpc\/get_my_coach_page/,async r=>{ await new Promise(x=>setTimeout(x,6000)); r.continue(); });
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'My Class Page'); await page.waitForTimeout(2500); log('X-034 loading: '+(await L.text(page,700)).replace(/\n+/g,' | ').slice(0,300)); await L.shot(page,P+'X-034','02-loading');
  await page.unrouteAll({behavior:'ignoreErrors'});
  const blob=con.join('\n'); log('console n='+con.length+' leaks names='+/Ria|Aarav|Li Wei|Pottery/.test(blob)+' jwt='+/eyJ[A-Za-z0-9_-]{20,}/.test(blob)); fs.writeFileSync(L.DIR+'logs/console-cp7.txt',con.map(x=>x.replace(/eyJ[A-Za-z0-9_-]{20,}/g,'[jwt]')).join('\n'));
}
