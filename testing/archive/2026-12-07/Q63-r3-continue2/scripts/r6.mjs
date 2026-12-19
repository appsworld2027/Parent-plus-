export default async function({S,L,log,q}){ const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|class_sessions/);
 const f=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
 await f('Starting from','2026-12-15'); await f('Generate up to','2026-12-29'); await page.getByRole('button',{name:'Monday',exact:true}).click(); await page.getByRole('button',{name:'Tuesday',exact:true}).click(); await page.waitForTimeout(300);
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000);
 log((await L.lines(page,/will be created|Skipped|2026-12|^Create/,20000)).join(' | '));
 // fail 2nd then retry
 let n=0; await page.route('**/rest/v1/rpc/save_class_session',r=>{ n++; if(n===2) r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}); else r.continue(); });
 await page.getByRole('button',{name:/^Create \d+ class/}).click(); await page.waitForTimeout(7000); log('create: '+(await L.lines(page,/created in|could not/,20000)).join(' | ')); await page.unroute('**/rest/v1/rpc/save_class_session');
 log(ev.map(e=>e.slice(0,330)).join('\n'));
}
