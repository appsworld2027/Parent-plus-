// midnight crossing on coach page. q: start (ISO UTC), tag
export default async function({S,L,log,q,mk,signIn}){ const H=await import('./h.mjs?'+Date.now()); const o=await mk('clk'); S.clk.page=o.page; const page=o.page;
 const start=q.get('start')||'2026-12-06T18:29:30Z'; const tag=q.get('tag')||'a';
 await page.clock.install({time:new Date(start)}); await signIn(page,'coach');
 const hdr=async()=> (await L.text(page,500)).split('\n').filter(l=>/day, \d+ \w+/.test(l)).slice(0,2).join(' / ');
 log('TODAY before: '+await hdr()); await H.shots(page,['login-session-stability-X-020'],tag+'-01-today-2359');
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
 const sel=async()=> page.evaluate(()=>[...document.querySelectorAll('[aria-pressed=true]')].map(e=>e.getAttribute('aria-label')||e.innerText).join(',')+' | h2:'+[...document.querySelectorAll('*')].filter(e=>e.children.length==0&&/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), \d+ \w+$/.test(e.innerText||'')).map(e=>e.innerText).slice(0,3).join(','));
 log('SCHED before: '+await sel()+' strip: '+(await L.text(page,600)).split('\n').filter(l=>/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), \d+ \w+$/.test(l)).slice(0,3));
 await page.clock.fastForward(95000); await page.waitForTimeout(1500);
 log('SCHED after +95s (no reload): '+await sel()+' strip: '+(await L.text(page,600)).split('\n').filter(l=>/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat), \d+ \w+$/.test(l)).slice(0,3)); await H.shots(page,['schedule-changes-X-018','class-reminders-X-018','core-classes-attendance-X-026','login-session-stability-X-021','class-announcements-X-022','holiday-calendar-X-012'],tag+'-02-schedule-after-midnight-no-reload');
 // stale-date action: open Add a class form, see default date
 await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(800);
 const dv=await page.getByLabel('Start date (YYYY-MM-DD)').inputValue(); log('Add-class default date after midnight (no reload): '+dv); await H.shots(page,['schedule-changes-X-018'],tag+'-03-addclass-default-date');
 await page.getByRole('button',{name:/Back|Cancel|Close/}).first().click().catch(()=>{}); 
 await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); log('TODAY after reload: '+await hdr()); await H.shots(page,['login-session-stability-X-020'],tag+'-04-today-after-reload-0001');
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500); log('SCHED after reload: '+await sel()); await H.shots(page,['login-session-stability-X-020'],tag+'-05-schedule-after-reload');
}
