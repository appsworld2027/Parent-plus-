export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const A=S.coach.page, B=S.dev2.page;
 const txt=async(p,re)=> (await L.text(p,12000)).split('\n').filter(l=>re.test(l)).slice(0,8).join(' | ')+' || alerts: '+(await p.locator('[role=alert]').allInnerTexts()).join(' / ').slice(0,300);
 for(const p of [A,B]){ await p.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(p); await H.day(p,'Fri, 11 Dec'); }
 const open=async(p,reason)=>{ await p.getByRole('button',{name:/^Cancel class Sunrise Under-10 at 09:00/}).click(); await p.waitForTimeout(600); await p.getByLabel(/Reason for cancelling/).fill(reason); };
 await open(A,'Device A reason (fictional Q62)'); await open(B,'Device B reason (fictional Q62)');
 await Promise.all([A.getByRole('button',{name:'Confirm cancel class'}).click(),B.getByRole('button',{name:'Confirm cancel class'}).click()]); await A.waitForTimeout(5000);
 log('CANCEL A: '+await txt(A,/09:00|Cancelled|Could not|could not|Reference|not cancelled/)); log('CANCEL B: '+await txt(B,/09:00|Cancelled|Could not|could not|Reference|not cancelled/));
 await A.screenshot({path:H.SH+'cancel-reason-X-013--01-device-A.png'}); await B.screenshot({path:H.SH+'cancel-reason-X-013--02-device-B.png'});
 for(const p of [A,B]) await p.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{}); 
 await A.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(A); await H.day(A,'Fri, 11 Dec'); log('A after reload: '+await txt(A,/Cancelled: /)); 
 // remind both at once on 12:00 class
 for(const p of [A,B]){ await p.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(p); await H.day(p,'Fri, 11 Dec'); }
 const rb=p=>p.getByRole('button',{name:/^Remind families about Sunrise Under-10 at 12:00/});
 await Promise.all([rb(A).click(),rb(B).click()]); await A.waitForTimeout(6000);
 log('REMIND A: '+await txt(A,/Reminder|reminder|notice/i)); log('REMIND B: '+await txt(B,/Reminder|reminder|notice/i));
 await A.screenshot({path:H.SH+'class-reminders-X-009--01-device-A.png'}); await B.screenshot({path:H.SH+'class-reminders-X-009--02-device-B.png'});
}
