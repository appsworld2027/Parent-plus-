export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|class_sessions/);
 await H.openBatch(page,'Saturday U12');
 await page.getByRole('button',{name:'Repeat a class weekly'}).click(); await page.waitForTimeout(700);
 const f=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v); const err=async()=>(await L.lines(page,/Pick at least|Enter |Class end|Generate up to|Choose|Use up to|Could not|created|No classes|skipped|Skipped/i,12000)).slice(0,6).join(' | ');
 const prev=async(tag)=>{ await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(2500); log(tag+' => '+await err()); };
 await prev('no day chosen');
 await page.getByRole('button',{name:'Monday',exact:true}).click();
 await f('Starting from','2026-13-45'); await f('Generate up to','2026-12-30'); await prev('bad date 2026-13-45');
 await f('Starting from','2026-12-14'); await f('Start time','25:00'); await prev('bad time 25:00'); await f('Start time','17:00'); await f('End time','16:00'); await prev('end before start'); await f('End time','17:00'); await prev('end == start');
 await f('End time','18:00'); await f('Generate up to','2026-12-10'); await prev('until before from (0 weeks)');
 await f('Generate up to','2027-03-08'); await prev('until 84 days after (13 weeks)'); await f('Generate up to','2027-03-07'); await prev('until 83 days after (12 weeks, boundary)');
 await page.getByText(/classes will be created|class will be created/).first().scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-005'],'01-12-weeks-preview');
 await f('Generate up to','2026-12-20'); await prev('1 week window (2 Mondays? 14 Dec and none)'); await H.shots(page,['repeating-classes-SC-005'],'02-1-week-preview');
 await f('Generate up to','2026-12-14'); await prev('same day single'); 
 await f('Generate up to','2026-12-1x'); await prev('malformed until');
 await H.shots(page,['repeating-classes-SC-004'],'01-refusals');
 log(ev.filter(e=>/REQ POST/.test(e)).length+' write requests during validation');
}
