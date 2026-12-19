import * as L from './lib.mjs'; const CR='/tmp/claude-0/s/934626150196/scratchpad/r3/creds/Q63-review/'; const F='b_run1.log'; const lg=s=>L.log(F,s);
const b=await L.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN'}); const page=await ctx.newPage();
import('node:fs').then(()=>0); await L.signIn(page,'qa-r3-q63-review-coach@example.test',(await import('node:fs')).readFileSync(CR+'coach.pw','utf8'));
console.log('signed');
const step=async(n,fn)=>{ try{ await fn(); }catch(e){ lg('ERR '+n+' '+String(e).slice(0,200)); } };
// X-018 instructor lines
await step('X-018',async()=>{ await L.openBatch(page,'Review Sunrise'); lg('X-018 sunrise: '+(await L.lines(page,/Instructor|students/,3000)).join('|')); await L.shot(page,'class-instructor-X-018','01-instructor-line'); await L.openBatch(page,'Review Saturday'); lg('X-018 sat: '+(await L.lines(page,/Instructor|students/,3000)).join('|')); await L.shot(page,'class-instructor-X-018','02-no-instructor'); });
// repeat
const seg=async()=>{ const t=await L.text(page); const i=t.indexOf('Generate up to'); const k=t.indexOf('Close',i); return t.slice(i,k+5).split('\n').join(' | '); };
const f=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
await step('repeat',async()=>{ await L.openBatch(page,'Review Sunrise'); await page.getByRole('button',{name:'Repeat a class weekly'}).click(); await page.waitForTimeout(600);
 await f('Starting from','2026-12-14'); await f('Generate up to','2027-03-07'); await f('Start time','10:00'); await f('End time','11:00'); const mon=page.getByRole('button',{name:'Monday',exact:true}); if(await mon.getAttribute('aria-pressed')!=='true') await mon.click();
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(2500); lg('SC-005 12wk: '+await seg()); await page.getByText(/will be created/).first().scrollIntoViewIfNeeded(); await L.shot(page,'repeating-classes-SC-005','01-12-weeks-preview');
 await f('Generate up to','2027-03-14'); await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(2500); lg('SC-004 13wk: '+await seg()); await L.shot(page,'repeating-classes-SC-004','02-13-weeks'); });
await step('partial',async()=>{ await f('Generate up to','2026-12-28'); await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(2500); lg('3wk preview: '+await seg());
 let n=0; await page.route('**/rest/v1/rpc/save_class_session',r=>{ n++; if(n===2) return r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'}); return r.continue(); });
 await page.getByRole('button',{name:/^Create \d+ class/}).click(); await page.waitForTimeout(5000); lg('SC-008 partial: '+(await L.lines(page,/created in|could not/)).join(' | ')); await page.getByText(/created in/).first().scrollIntoViewIfNeeded(); await L.shot(page,'repeating-classes-SC-008','01-partial-failure'); await page.unroute('**/rest/v1/rpc/save_class_session'); });
// reschedule
await step('resched',async()=>{ await L.jump(page,'2026-12-14'); lg('day: '+(await L.lines(page,/Review Sunrise|Edit class/,5000)).join('|')); const eb=page.getByRole('button',{name:/^Edit class Review Sunrise at 10:00/}).first(); await eb.click(); await page.waitForTimeout(1500); await page.getByLabel('Start time (HH:MM, 24 hour)').fill('11:00'); await page.getByLabel('End time (HH:MM, 24 hour)').fill('12:00'); await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(3500); lg('edit: '+(await L.lines(page,/saved|could/i)).join('|'));
 await L.openBatch(page,'Review Sunrise'); await L.scrollTo(page,'Rescheduled classes'); lg('SC-010 hist: '+(await L.lines(page,/Last \d|Rescheduled|->|→/)).join('|')); await L.shot(page,'venue-reschedule-history-Q7-004','01-history'); });
await step('resched-fail',async()=>{ await page.route('**/rest/v1/class_reschedules**',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom"}'})); await L.openBatch(page,'Review Sunrise'); await page.unroute('**/rest/v1/class_reschedules**').catch(()=>{}); });
await b.close();
