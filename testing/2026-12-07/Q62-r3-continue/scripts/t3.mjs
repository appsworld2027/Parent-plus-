// q: start ISO, tag, tz, remind=1 to capture reminder text before/after midnight (routes fulfilled locally, nothing sent)
export default async function({S,L,log,q,B,signIn}){ const H=await import('./h.mjs?'+Date.now());
 const start=q.get('start'); const tag=q.get('tag'); const tz=q.get('tz')||'Asia/Kolkata';
 if(S.t3){ await S.t3.ctx.close().catch(()=>{}); }
 const ctx=await B.newContext({viewport:{width:390,height:844},timezoneId:tz,locale:'en-IN'}); const page=await ctx.newPage(); S.t3={ctx,page};
 await signIn(page,'coach'); await page.clock.install({time:new Date(start)}); await page.reload({waitUntil:'domcontentloaded'}); await L.waitToday(page);
 const msgs=[]; await page.route('**/rest/v1/rpc/*announcement*',async r=>{ const rq=r.request(); if(rq.method()==='POST'){ try{ msgs.push(JSON.parse(rq.postData()||'{}').message); }catch{} return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{announcement_id:'00000000-0000-0000-0000-000000000000',duplicate:false,recipients:1}])}); } return r.continue(); });
 const dh=async()=> (await L.text(page,900)).split('\n').filter(l=>/(Mon|Tues?|Wednes|Thurs|Fri|Satur|Sun)day, \d+ \w+/.test(l)).slice(0,1).join(' / ');
 log('device tz '+tz+' clock start '+start+' TODAY: '+await dh());
 const sel=()=>page.evaluate(()=>[...document.querySelectorAll('[aria-pressed=true]')].map(e=>e.getAttribute('aria-label')||e.innerText).join(','));
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500); log('SCHED selected before: '+await sel());
 const hint=async()=> (await L.text(page,6000)).split('\n').filter(l=>/national holiday/.test(l)).join(' | ')||'(no national-holiday prompt)';
 log('national prompt before: '+await hint());
 const remind=async(label)=>{ const b=page.getByRole('button',{name:/^Remind families about/}); if(!(await b.count())) { log(label+': no remind button on selected day'); return; } await b.first().click(); await page.waitForTimeout(3000); log(label+' reminder text: '+msgs.slice(-1)[0]); };
 if(q.get('remind')){ await page.getByRole('button',{name:q.get('remindday'),exact:true}).click(); await page.waitForTimeout(2500); await remind('BEFORE midnight'); await page.getByRole('button',{name:q.get('remindday'),exact:true}).click().catch(()=>{}); }
 await page.clock.fastForward(95000); await page.waitForTimeout(1500);
 log('SCHED selected after midnight (no reload): '+await sel()+' ; national prompt: '+await hint());
 await H.shots(page,q.get('ids').split(','),tag+'-20-schedule-after-midnight-no-reload');
 if(q.get('remind')){ await remind('AFTER midnight'); }
 await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(800); log('Add-a-class default start date after midnight (no reload): '+await page.getByLabel('Start date (YYYY-MM-DD)').inputValue()); await H.shots(page,q.get('ids').split(','),tag+'-22-addclass-default-after-midnight'); await page.getByRole('button',{name:/Back|Cancel|Close/}).first().click().catch(()=>{}); await page.waitForTimeout(800);
 await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500); log('TODAY after midnight, tab switched: '+await dh());
 await page.reload({waitUntil:'domcontentloaded'}); await L.waitToday(page); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500); log('after reload SCHED selected: '+await sel()+' ; national prompt: '+await hint()); await H.shots(page,q.get('ids').split(','),tag+'-21-schedule-after-reload');
}
