export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ids=['schedule-changes-X-014','cancel-reason-X-018','class-reminders-X-014','core-classes-attendance-X-024'];
 await page.route('**/rest/v1/rpc/**',async r=>{ await new Promise(x=>setTimeout(x,7000)); await r.continue(); });
 await page.reload({waitUntil:'domcontentloaded'}); await page.waitForTimeout(2500); log('after reload (rpc delayed 7 s): '+(await L.text(page,500)).replace(/\n+/g,' | '));
 await H.shots(page,ids,'05-loading-after-reload');
 await page.getByRole('tab',{name:'Schedule',exact:true}).click({timeout:20000}).catch(e=>log('tab click: '+e.message.slice(0,60))); await page.waitForTimeout(1500); log('schedule tab loading: '+(await L.text(page,1200)).replace(/\n+/g,' | ')); await H.shots(page,ids,'06-schedule-loading');
 await page.waitForTimeout(12000); await page.unroute('**/rest/v1/rpc/**');
 await H.day(page,'Sat, 12 Dec'); log('SATURDAY one child: '+(await L.text(page,8000)).split('\n').filter(l=>/\d+ child/.test(l)).join(' | ')); await H.shots(page,ids,'07-one-child-class');
}
