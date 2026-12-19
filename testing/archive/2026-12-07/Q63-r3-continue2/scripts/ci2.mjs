import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const tc=S.tok.coach; const SES='85e75061-b9ed-4787-80ce-6c54926b88a1'; const ev=[]; L.trace(page,ev,/rpc\/save_class|rpc\/set_class/);
 await H.jump(page,'2026-12-14'); await page.getByRole('button',{name:/^Edit class Sunrise Under-10 at 11:00/}).click(); await page.waitForTimeout(1500);
 const inst=page.getByLabel(/Instructor for this class/); await inst.fill('Lost Response Instructor Test');
 await page.route('**/rest/v1/rpc/set_class_instructor',async r=>{ await r.fetch(); await r.abort('failed'); }); await page.route('**/rest/v1/rpc/save_class_session',async r=>{ await r.fetch(); await r.abort('failed'); });
 await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(4000); log('LOST RESPONSE: '+(await L.lines(page,/saved|could|confirm|retry|PP-/i,8000)).slice(0,3).join(' | ')); log('field now: '+await inst.inputValue().catch(()=>'(form closed)')); await H.shots(page,['class-instructor-X-015'],'01-lost-response');
 log('stored after lost response: '+(await A.get(page,tc,'class_sessions?select=instructor&id=eq.'+SES)).slice(0,100));
 await page.unroute('**/rest/v1/rpc/set_class_instructor'); await page.unroute('**/rest/v1/rpc/save_class_session');
 if(await page.getByRole('button',{name:'Save class'}).count()){ await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3500); log('RETRY: '+(await L.lines(page,/saved|could/i,8000)).slice(0,2).join('|')); }
 log('stored after retry: '+(await A.get(page,tc,'class_sessions?select=instructor,starts_at&batch_id=eq.1ffd1153-87b9-43e2-a25d-ad74d56cd732&starts_at=gte.2026-12-14T00:00:00Z&starts_at=lt.2026-12-15T00:00:00Z')).slice(0,300)); await H.shots(page,['class-instructor-X-015'],'02-after-retry');
 log(ev.map(e=>e.slice(0,110)).join('\n'));
}
