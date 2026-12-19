export default async function({S,L,log,q}){ const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/save_class_session/);
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000);
 log((await L.lines(page,/will be created|Skipped|2026-12/,20000)).join(' | '));
 const b=page.getByRole('button',{name:/^Create \d/}); log('create btn '+await b.count()); if(await b.count()){ await b.click(); await page.waitForTimeout(4500); }
 log((await L.lines(page,/created in|could not/,20000)).join(' | ')); log(ev.join('\n').slice(0,1500)); }
