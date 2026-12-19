export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/save_class|rpc\/send|announce/);
 await H.openBatch(page,'Sunrise Under-10'); await page.getByRole('button',{name:'Repeat a class weekly'}).click(); await page.waitForTimeout(600);
 const f=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
 await f('Starting from','2026-12-14'); await f('Generate up to','2026-12-21'); await f('Start time','10:00'); await f('End time','11:00');
 const mon=page.getByRole('button',{name:'Monday',exact:true}); if(await mon.getAttribute('aria-pressed')!=='true') await mon.click();
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(2500); log((await L.lines(page,/will be created|Skipped|^Create/,30000)).join(' | '));
 await page.getByRole('button',{name:/^Create \d+ class/}).click(); await page.waitForTimeout(4000); log((await L.lines(page,/created in|could not/,30000)).join(' | '));
 await page.getByText(/created in/).first().scrollIntoViewIfNeeded(); await H.shots(page,['repeating-classes-SC-011','repeating-classes-Q7-005'],'01-sunrise-created');
 await H.jump(page,'2026-12-14'); log('SCHEDULE: '+(await L.lines(page,/Sunrise|Mon, 14|Scheduled|Instructor/,6000)).slice(0,10).join('|')); await H.shots(page,['repeating-classes-SC-011','repeating-classes-Q7-005'],'02-in-schedule');
 const pp=S.parent.page; await pp.reload({waitUntil:'networkidle'}); await pp.waitForTimeout(4000); const t=(await L.text(pp,6000)).split('\n').join(' | '); log('PARENT: '+t.slice(0,1500));
 log(ev.join('\n').slice(0,800));
}
