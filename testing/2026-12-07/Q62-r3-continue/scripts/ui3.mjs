export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ids=['schedule-changes-X-014','cancel-reason-X-018','class-reminders-X-014','core-classes-attendance-X-024']; const ev=[]; L.trace(page,ev,/supabase/);
 await page.route('**/rest/v1/**',async r=>{ await new Promise(x=>setTimeout(x,8000)); await r.continue(); });
 await page.reload({waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Schedule',exact:true}).waitFor({timeout:30000}).catch(()=>{});
 await page.getByRole('tab',{name:'Schedule',exact:true}).click({timeout:20000}).catch(e=>log('tab: '+e.message.slice(0,60))); await page.waitForTimeout(1200);
 log('schedule loading: '+(await L.text(page,900)).replace(/\n+/g,' | ')); await H.shots(page,ids,'08-schedule-loading-delayed-rest');
 log(ev.filter(e=>/REQ/.test(e)).slice(0,8).join('\n')); await page.waitForTimeout(14000); await page.unroute('**/rest/v1/**');
}
