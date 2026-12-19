export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/post_batch|send_batch/); const msgs=async(re)=> (await L.text(page,12000)).split('\n').filter(l=>re.test(l)).slice(0,10).join(' | ');
 await page.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(page); await H.day(page,'Fri, 11 Dec');
 const btn=()=>page.getByRole('button',{name:/^Remind families about Sunrise Under-10 at 10:30/});
 await page.route('**/rest/v1/rpc/*announcement*',async r=>{ const resp=await r.fetch(); ev.push('REAL ANSWER '+resp.status()+' '+(await resp.text()).slice(0,120)); await r.abort('connectionreset'); });
 await btn().click(); await page.waitForTimeout(5000); log('LOST: '+await msgs(/Reminder|could not|Could not|Reference|sent/i)); await H.shots(page,['class-reminders-X-011'],'03-fresh-class-response-lost'); await page.unroute('**/rest/v1/rpc/*announcement*');
 await btn().click(); await page.waitForTimeout(5000); log('RETRY: '+await msgs(/Reminder|could not|Could not|Reference|already|sent/i)); await H.shots(page,['class-reminders-X-011'],'04-fresh-class-retry'); log(ev.join('\n')); }
