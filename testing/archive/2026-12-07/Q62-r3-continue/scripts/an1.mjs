export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const A=S.coach.page, B=S.dev2.page;
 const txt=async(p,re)=> (await L.text(p,14000)).split('\n').filter(l=>re.test(l)).slice(0,6).join(' | ')+' || alerts: '+(await p.locator('[role=alert]').allInnerTexts()).join(' / ').slice(0,200);
 for(const p of [A,B]){ await p.reload({waitUntil:'networkidle'}).catch(()=>{}); await L.waitToday(p); await p.getByLabel('Announcement message').scrollIntoViewIfNeeded(); await p.getByRole('button',{name:'Batch Saturday U12'}).click(); await p.waitForTimeout(1500); await p.getByLabel('Announcement message').fill('Concurrent announcement test (fictional Q62) 1'); }
 log('audience line A: '+await txt(A,/connected guardian/));
 await Promise.all([A.getByRole('button',{name:'Post announcement'}).click(),B.getByRole('button',{name:'Post announcement'}).click()]); await A.waitForTimeout(5000);
 log('A: '+await txt(A,/Posted|already|Could not|offline/i)); log('B: '+await txt(B,/Posted|already|Could not|offline/i));
 await A.getByLabel('Announcement message').scrollIntoViewIfNeeded(); await A.screenshot({path:H.SH+'class-announcements-X-013--01-device-A.png'}); await B.getByLabel('Announcement message').scrollIntoViewIfNeeded(); await B.screenshot({path:H.SH+'class-announcements-X-013--02-device-B.png'}); }
