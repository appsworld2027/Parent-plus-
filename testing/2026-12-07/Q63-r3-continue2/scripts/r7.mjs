export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|class_sessions/);
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000);
 log((await L.lines(page,/will be created|Skipped|^Create/,20000)).join(' | '));
 await H.shots(page,['repeating-classes-SC-008'],'03-retry-preview-only-missing');
 const b=page.getByRole('button',{name:/^Create \d+ class/}); if(await b.count()){ await b.click(); await page.waitForTimeout(9000); }
 log('create: '+(await L.lines(page,/created in|could not|Loading/,20000)).join(' | ')); log(ev.map(e=>e.slice(0,300)).join('\n'));
}
