export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await page.unroute('**/rest/v1/rpc/**').catch(()=>{});
 const kill=()=>page.route('**/rest/v1/rpc/**',r=>r.fulfill({status:401,contentType:'application/json',body:'{"code":"PGRST301","message":"JWT expired"}'}));
 const msg=async()=> (await L.text(page,14000)).split('\n').filter(l=>/sign in|Sign in|session|expired|not saved|could not|not cancelled|not restored|retry|Retry|not confirmed|refused/i.test(l)).slice(0,4).join(' | ');
 await H.jump(page,'2026-12-08'); await kill();
 await page.getByRole('button',{name:'Restore class Saturday U12 at 18:00'}).click(); await page.waitForTimeout(2500); log('RESTORE@401: '+await msg()); await H.shots(page,['schedule-changes-X-012'],'01-restore-401');
 await page.getByRole('button',{name:'Remind families about Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(2500); log('REMIND@401: '+await msg()); await H.shots(page,['class-reminders-X-012'],'01-remind-401');
 await page.getByRole('button',{name:'Edit class Sunrise Under-10 at 16:00'}).click(); await page.waitForTimeout(1200); await page.getByLabel(/Instructor for this class/).fill('Session Test Instructor'); await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(2500); log('INSTR@401: '+await msg()); await H.shots(page,['class-instructor-X-016'],'01-instructor-401');
 await page.unroute('**/rest/v1/rpc/**');
 log(ev.filter(e=>/DONE|FAIL/.test(e)).map(e=>e.slice(0,140)).join('\n'));
}
