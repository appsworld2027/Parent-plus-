// midnight pass in a device whose time zone is New York; academy is Asia/Kolkata. q: start, tag
export default async function({S,L,log,q,B,signIn}){ const H=await import('./h.mjs?'+Date.now());
 const start=q.get('start')||'2026-12-06T18:29:30Z'; const tag=q.get('tag')||'b';
 if(S.ny){ await S.ny.ctx.close().catch(()=>{}); }
 const ctx=await B.newContext({viewport:{width:390,height:844},timezoneId:'America/New_York',locale:'en-IN'}); const page=await ctx.newPage(); S.ny={ctx,page};
 await page.clock.install({time:new Date(start)}); await signIn(page,'coach');
 const dh=async()=> (await L.text(page,900)).split('\n').filter(l=>/(Mon|Tues?|Wednes|Thurs|Fri|Satur|Sun)day, \d+ \w+|Next class/.test(l)).slice(0,3).join(' / ');
 log('NY device, academy IST. TODAY 23:59 IST: '+await dh()); await H.shots(page,['login-session-stability-X-020'],tag+'-10-today-2359-ny-device');
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
 await page.getByRole('button',{name:'Mon, 7 Dec',exact:true}).click(); await page.waitForTimeout(2500);
 log('Mon 7 Dec classes: '+(await L.text(page,3000)).split('\n').filter(l=>/Attendance for|Remind families|Scheduled/.test(l)).join(' | '));
 const att=page.getByRole('button',{name:/^Attendance for Sunrise Under-10 at 23:00/}); log('attendance btn count '+await att.count());
 if(await att.count()){ await att.first().click(); await page.waitForTimeout(2500); log('Attendance BEFORE midnight (23:59 IST) for 7 Dec class: '+(await L.text(page,1200)).split('\n').filter(l=>/opens|Attendance|Present|Save/i.test(l)).slice(0,5).join(' | ')); await H.shots(page,['core-classes-attendance-X-026'],tag+'-11-attendance-before-midnight'); const bk=page.getByRole('button',{name:/Back|Close/}).first(); await bk.click().catch(()=>{}); await page.waitForTimeout(1000); }
 await page.clock.fastForward(95000); await page.waitForTimeout(1500);
 log('SCHED selected after midnight (no reload): '+await page.evaluate(()=>[...document.querySelectorAll('[aria-pressed=true]')].map(e=>e.getAttribute('aria-label')||e.innerText).join(',')));
 const att2=page.getByRole('button',{name:/^Attendance for Sunrise Under-10 at 23:00/}); log('attendance btn count after '+await att2.count());
 if(await att2.count()){ await att2.first().click(); await page.waitForTimeout(2500); log('Attendance AFTER midnight (00:01 IST, no reload): '+(await L.text(page,1200)).split('\n').filter(l=>/opens|Attendance|Present|Save|Marked/i.test(l)).slice(0,6).join(' | ')); await H.shots(page,['core-classes-attendance-X-026'],tag+'-12-attendance-after-midnight'); await page.getByRole('button',{name:/Back|Close/}).first().click().catch(()=>{}); await page.waitForTimeout(1000);} 
 await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(3000);
 log('TODAY after midnight, switched tab, no reload: '+await dh()); await H.shots(page,['login-session-stability-X-021'],tag+'-13-today-after-midnight-no-reload');
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2000);
 await page.getByRole('button',{name:'Holidays',exact:true}).click(); await page.waitForTimeout(2500);
 log('Holidays panel date field value: '+await page.getByLabel('Holiday date').inputValue().catch(()=>'n/a')); await H.shots(page,['holiday-calendar-X-012'],tag+'-14-holiday-panel-after-midnight');
 await page.getByRole('button',{name:'Mark this day as a holiday'}).first().scrollIntoViewIfNeeded().catch(()=>{});
 log('Mark-day label text: '+(await L.text(page,6000)).split('\n').filter(l=>/Mark this day|holiday/i.test(l)).slice(0,6).join(' | '));
}
