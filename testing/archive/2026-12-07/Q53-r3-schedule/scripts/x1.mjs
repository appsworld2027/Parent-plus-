export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 const kill=()=>page.route('**/rest/v1/rpc/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
 const msg=async()=> (await L.text(page,14000)).split('\n').filter(l=>/sign in|Sign in|session|expired|not saved|could not|not cancelled|not restored|retry|Retry|not confirmed|refused/i.test(l)).slice(0,5).join(' | ');
 await page.unroute('**/rest/v1/rpc/**').catch(()=>{});
 // cancel under 401 (26 Jan)
 await H.sched(page); await kill(); await H.jump(page,'2027-01-26'); await page.getByRole('button',{name:'Cancel class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(600);
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Session test (fictional Q53)'); await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(2500); log('CANCEL@401: '+await msg()); await H.shots(page,['cancel-reason-X-016'],'01-cancel-401');
 // remind under 401 (8 Dec)
 await page.unroute('**/rest/v1/rpc/**'); await H.day(page,'Tue, 8 Dec'); await kill();
 await page.getByRole('button',{name:'Restore class Saturday U12 at 18:00'}).click(); await page.waitForTimeout(2500); log('RESTORE@401: '+await msg()); await H.shots(page,['schedule-changes-X-012'],'01-restore-401');
 await page.getByRole('button',{name:'Remind families about Saturday U12 at 18:00'}).click().catch(()=>log('no remind btn (cancelled class)'));
 await page.getByRole('button',{name:'Remind families about Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(2500); log('REMIND@401: '+await msg()); await H.shots(page,['class-reminders-X-012'],'01-remind-401');
 await page.getByRole('button',{name:'Edit class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(1200); await page.getByLabel(/Instructor for this class/).fill('Session Test Instructor'); await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(2500); log('INSTR@401: '+await msg()); await H.shots(page,['class-instructor-X-016'],'01-instructor-401');
 await page.unroute('**/rest/v1/rpc/**');
 log(ev.filter(e=>/DONE|FAIL/.test(e)).map(e=>e.slice(0,140)).join('\n'));
}
