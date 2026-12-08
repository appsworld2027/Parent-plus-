import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/save_class_session/);
 const f=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
 const seg=async(n=380)=>{ const t=await L.text(page,20000); const i=t.indexOf('Preview dates'); return t.slice(i,i+n).split('\n').join(' | '); };
 await f('Starting from','2026-12-14'); await f('Generate up to','2026-12-28');
 // SC-009 lookup fails
 await page.route('**/rest/v1/class_sessions**',r=>r.request().method()==='GET'?r.abort('failed'):r.continue());
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3500); log('SC-009 lookup fails => '+await seg(200)); await page.getByText('Could not check existing classes').scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-009'],'01-lookup-failed');
 await page.unroute('**/rest/v1/class_sessions**');
 log('sessions created after failed lookup (write requests) = '+ev.filter(e=>/REQ/.test(e)).length);
 // SC-008 partial failure
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000); log('preview => '+await seg(250));
 let n=0; await page.route('**/rest/v1/rpc/save_class_session',r=>{ n++; if(n===2) r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}); else r.continue(); });
 await page.getByRole('button',{name:/^Create 3 classes$/}).click(); await page.waitForTimeout(6000); log('SC-008 after create: '+(await L.lines(page,/created|could not be saved/,20000)).join(' | '));
 await page.getByText(/could not be saved/).first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-008'],'01-partial-failure');
 await page.unroute('**/rest/v1/rpc/save_class_session');
 await page.getByRole('button',{name:'Preview dates'}).click().catch(async()=>{ await page.getByRole('button',{name:'Repeat a class weekly'}).click(); }); await page.waitForTimeout(500);
 log('form open? '+(await page.getByLabel('Starting from',{exact:true}).count()));
}
