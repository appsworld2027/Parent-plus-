import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const tc=S.tok.coach; const B='1ffd1153-87b9-43e2-a25d-ad74d56cd732'; const ev=[]; L.trace(page,ev,/rpc\/publish|rpc\/get_coach_teaching/);
 const seg=async(n=14)=>{ const t=(await L.text(page,30000)).split('\n'); const i=t.findIndex(l=>/^Teaching path$/.test(l)); return t.slice(i,i+n).join(' | '); };
 const vers=async()=>{ const r=await A.call(page,tc,'get_coach_teaching_path',{target_batch:B}); try{ const j=JSON.parse(r.slice(4)); return j.map(x=>x.version).join(','); }catch{ return r.slice(0,120);} };
 const mkDraft=async(txt)=>{ await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3000); const cont=page.getByRole('button',{name:'Continue editing draft'}); if(await cont.count()){ await cont.click(); await page.waitForTimeout(1200); return; }
  await page.getByRole('button',{name:/Describe changes to how you teach|Describe how you teach/}).first().click(); await page.waitForTimeout(1000); await page.getByLabel('Your words (check and correct)',{exact:true}).fill(txt); await page.getByRole('button',{name:'Draft my path'}).click(); await page.waitForTimeout(600);
  for(let i=0;i<6 && !(await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).count());i++){ await page.getByRole('button',{name:/Next question/}).first().click({timeout:3000}).catch(()=>{}); await page.waitForTimeout(300); }
  await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click({timeout:8000}); await page.waitForTimeout(2500); };
 log('versions before: '+await vers());
 // SC-039 / X-014: publish fails with 500
 await mkDraft('Fault test words (fictional Q63)'); await page.getByLabel('Stage 1 name',{exact:true}).fill('Fault test stage');
 await page.route('**/rest/v1/rpc/publish_teaching_path',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}));
 await page.getByRole('button',{name:'Approve path'}).click(); await page.waitForTimeout(3000); log('500 APPROVE: '+await seg(12)); await H.shots(page,['teaching-path-SC-039','teaching-path-X-014'],'01-share-failed'); log('versions after 500: '+await vers());
 const sh=page.getByRole('button',{name:'Share with parents'}); log('share btn '+await sh.count()); if(await sh.count()){ await sh.click(); await page.waitForTimeout(2500); log('RETRY STILL 500: '+await seg(8)); }
 await page.unroute('**/rest/v1/rpc/publish_teaching_path');
 if(await sh.count()){ await sh.click(); await page.waitForTimeout(3000); log('RETRY OK: '+await seg(10)); await H.shots(page,['teaching-path-SC-039','teaching-path-X-014'],'02-share-retry-ok'); }
 log('versions after retry: '+await vers());
 log(ev.map(e=>e.slice(0,120)).join('\n'));
}
