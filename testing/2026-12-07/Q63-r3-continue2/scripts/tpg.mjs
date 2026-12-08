import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const tc=S.tok.coach; const B='1ffd1153-87b9-43e2-a25d-ad74d56cd732'; const ev=[]; L.trace(page,ev,/rpc\/publish|rpc\/get_coach_teaching/);
 const seg=async(n=10)=>{ const t=(await L.text(page,30000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 const vers=async()=>{ const r=await A.call(page,tc,'get_coach_teaching_path',{target_batch:B}); return (r.match(/"version":(\d+)/g)||[]).join(','); };
 const mkDraft=async(txt)=>{ await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3000); const cont=page.getByRole('button',{name:'Continue editing draft'}); if(await cont.count()){ await cont.click(); await page.waitForTimeout(1200); return; }
  await page.getByRole('button',{name:/Describe changes to how you teach|Describe how you teach/}).first().click(); await page.waitForTimeout(1000); await page.getByLabel('Your words (check and correct)',{exact:true}).fill(txt); await page.getByRole('button',{name:'Draft my path'}).click(); await page.waitForTimeout(1500); };
 log('versions before: '+await vers());
 // X-015 lost response
 await mkDraft('Lost response test (fictional Q63)'); await page.getByLabel('Stage 1 name',{exact:true}).fill('Lost response stage');
 await page.route('**/rest/v1/rpc/publish_teaching_path',async r=>{ await r.fetch(); await r.abort('failed'); });
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3500); log('LOST RESPONSE: '+await seg(8)); log('versions on server after lost response: '+await vers()); await H.shots(page,['teaching-path-X-015'],'01-lost-response');
 await page.unroute('**/rest/v1/rpc/publish_teaching_path'); const sh=page.getByRole('button',{name:'Share with parents'}); if(await sh.count()){ await sh.click(); await page.waitForTimeout(3000); log('SHARE RETRY: '+await seg(6)); }
 log('versions after retry: '+await vers()); await H.shots(page,['teaching-path-X-015'],'02-after-retry');
 // X-016 ended session
 await mkDraft('Session end test (fictional Q63)'); await page.getByLabel('Stage 1 name',{exact:true}).fill('Session end stage');
 await page.route('**/rest/v1/rpc/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3000); log('401 APPROVE: '+await seg(8)); log('sign-in text? '+(await L.lines(page,/sign in|Sign in|session/i,20000)).slice(0,3).join('|')); await H.shots(page,['teaching-path-X-016'],'01-approve-session-ended');
 await page.unroute('**/rest/v1/rpc/**'); log('versions after 401: '+await vers());
 // X-017 load failure
 await page.route('**/rest/v1/rpc/get_coach_teaching_path',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3500); log('LOAD FAIL: '+await seg(8)); const tt=page.getByText('Teaching path',{exact:true}).first(); await tt.scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['teaching-path-X-017'],'01-load-failed');
 await page.unroute('**/rest/v1/rpc/get_coach_teaching_path');
 log(ev.map(e=>e.slice(0,110)).join('\n'));
}
