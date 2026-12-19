export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/send_batch/);
 const A=page.getByLabel('Announcement text',{exact:true}); await A.scrollIntoViewIfNeeded(); const sb=page.getByRole('button',{name:'Send announcement'});
 const st=async()=> (await L.text(page,12000)).split('\n').filter(l=>/^Sent|could not|not sent|Retry|retry|failed|families have not/i.test(l)).slice(0,5).join(' | ');
 // (1) 500 before server: text kept, plain message
 await page.waitForTimeout(6000); await A.fill('Failure test A (fictional Q53)'); await page.waitForTimeout(500);
 await page.route('**/rpc/send_batch_announcement',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await sb.click(); await page.waitForTimeout(3000); log('500: '+await st()+' | field kept='+(await A.inputValue())); await H.shots(page,['class-announcements-CP12.3-F'],'01-send-500');
 await page.unroute('**/rpc/send_batch_announcement');
 // (2) lost response after server saved: continue then abort
 await page.route('**/rpc/send_batch_announcement',async r=>{ await r.fetch(); await r.abort('failed'); });
 await page.waitForTimeout(4000); await sb.click(); await page.waitForTimeout(3500); log('lostresp: '+await st()+' | field='+(await A.inputValue())); await H.shots(page,['class-announcements-CP12.3-F'],'02-lost-response');
 await page.unroute('**/rpc/send_batch_announcement');
 await page.waitForTimeout(4000); await sb.click().catch(e=>log('retry click err '+e.message.slice(0,80))); await page.waitForTimeout(3500); log('retry: '+await st());
 log(ev.map(e=>e.slice(0,200)).join('\n'));
}
