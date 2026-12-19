export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const A=S.coach.page, B=S.dev2.page;
 const txt=async(p,re)=> (await L.text(p,12000)).split('\n').filter(l=>re.test(l)).slice(0,8).join(' | ')+' || alerts: '+(await p.locator('[role=alert]').allInnerTexts()).join(' / ').slice(0,200);
 // ---- holiday same date at once
 for(const p of [A,B]){ await p.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(p); await H.day(p,'Sun, 13 Dec'); if(!(await p.getByLabel('Holiday date').count())) await p.getByRole('button',{name:'Holidays',exact:true}).click(); await p.waitForTimeout(1500); }
 for(const [p,n] of [[A,'Dev A'],[B,'Dev B']]){ await p.getByLabel('Holiday date').fill('2027-03-03'); await p.getByLabel('Holiday name').fill('Same day '+n+' (fictional Q62)'); }
 await Promise.all([A.getByRole('button',{name:'Add holiday'}).click(),B.getByRole('button',{name:'Add holiday'}).click()]); await A.waitForTimeout(4500);
 log('HOLIDAY A: '+await txt(A,/Holiday added|Could not|2027-03-03/)); log('HOLIDAY B: '+await txt(B,/Holiday added|Could not|2027-03-03/));
 await H.shots(A,['holiday-calendar-X-025','pilot-polish-Q7-007'],'01-device-A-after-same-holiday'); 
 const shB=B; await B.screenshot({path:H.SH+'holiday-calendar-X-025--02-device-B-after-same-holiday.png'});
 // double tap on one device
 await A.getByLabel('Holiday date').fill('2027-03-04'); await A.getByLabel('Holiday name').fill('Double tap (fictional Q62)'); const b=A.getByRole('button',{name:'Add holiday'}); await Promise.all([b.click(),b.click({force:true}).catch(()=>{})]); await A.waitForTimeout(4000);
 log('DOUBLE TAP A: '+await txt(A,/Holiday added|Could not|2027-03-04/)); await H.shots(A,['pilot-polish-Q7-007'],'02-double-tap-add');
 await A.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(A); await H.day(A,'Sun, 13 Dec'); await A.getByRole('button',{name:'Holidays',exact:true}).click(); await A.waitForTimeout(2500); log('LIST after reload A: '+await txt(A,/^2027|^2026-12-25/));
}
