import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ const seen=[]; 
  await page.route(/supabase\.co\/(rest|rpc)\/v1\/.*(message|inbox|thread)/i,r=>{ seen.push(r.request().url().replace(/^https:\/\/[^/]+/,'').slice(0,80)); r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}); });
  await page.reload({waitUntil:'networkidle'}); for(let i=0;i<3;i++){ if(await page.getByRole('tab',{name:'Today',exact:true}).count()) break; await page.getByRole('button',{name:'Retry',exact:true}).click({timeout:2000}).catch(()=>{}); await page.waitForTimeout(5000); }
  await H.waitNeeds(page); await page.waitForTimeout(3000); const t=await H.text(page,12000); const i=t.indexOf('Messages'); log('urls faulted: '+[...new Set(seen)].join(' ; ')); log('slot: '+t.slice(i,i+300).replace(/\n/g,' | ')); log(JSON.stringify((await H.btns(page)).filter(b=>/try again|retry|message/i.test(b))));
  await H.shotAt(page,'coach-v3-nav-today-SC-019','01-inbox-error','Messages',{exact:true});
  await page.unroute(/supabase\.co\/(rest|rpc)\/v1\/.*(message|inbox|thread)/i);
  const b=page.getByRole('button',{name:/Try again/i}).first(); if(await b.count()){ await b.click(); await page.waitForTimeout(3500); log('after Try again: '+(await H.text(page,12000)).split('\n').filter(l=>/unread|could not|No new messages/i.test(l)).slice(0,2).join('|')); await H.shot(page,'coach-v3-nav-today-SC-019','02-after-try-again'); }
}
