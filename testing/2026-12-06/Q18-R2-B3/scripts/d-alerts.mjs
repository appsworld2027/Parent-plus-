export default async function(S,log){ const L=S.L,p=S.pages.owner2.page;
 const urls=new Set(); const h=r=>{ if(/rest\/v1/.test(r.url())) urls.add(r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').split('?')[0]); }; p.on('request',h);
 await L.home(p); await L.settle(p); p.off('request',h); log('URLS',JSON.stringify([...urls].filter(u=>/attend|absen|pattern|streak/i.test(u))));
 await p.route(/attendance_alerts|absence|attendance_patterns|get_attendance_streak/i, r=>r.fulfill({status:500,body:'{"message":"injected"}'}));
 await L.home(p); await L.settle(p); const t=await L.texts(p,12000); const i=t.indexOf('Attendance alerts'); log('FAIL view',i<0?'no alerts card':t.slice(i,i+300)); const e=t.match(/[^|]*(could not|Reference)[^|]*/g); log('ERRS',JSON.stringify(e)); log('console',JSON.stringify(p.__log.console.slice(-3)));
 await L.shot(p,'attendance-patterns-X-008','01-alerts-load-failure'); await p.unrouteAll();
 // timezone + midnight
 const o=await S.mk('ownerNY',{tz:'America/New_York'}); const q=o.page; await q.clock.install({time:new Date('2026-12-06T18:29:00Z')});
 await L.signin(q,S.email.owner,S.pw.owner); await q.getByText('☰',{exact:true}).first().waitFor({timeout:30000}); await L.settle(q);
 let u=await L.texts(q,12000); log('NY 23:59 IST', u.match(/Today’s classes \| [^|]*/)?.[0], u.match(/(Sunday|Monday), \d+ Dec/)?.[0], u.slice(u.indexOf('Attendance alerts'),u.indexOf('Attendance alerts')+160)); await L.shot(q,'attendance-patterns-X-012','01-2359-ist-ny-device');
 await q.clock.fastForward('02:00'); await q.reload(); await q.getByText('☰',{exact:true}).first().waitFor({timeout:30000}); await L.settle(q);
 u=await L.texts(q,12000); log('NY 00:01 IST', u.match(/Today’s classes \| [^|]*/)?.[0], u.match(/(Sunday|Monday), \d+ Dec/)?.[0], u.slice(u.indexOf('Attendance alerts'),u.indexOf('Attendance alerts')+160)); await L.shot(q,'attendance-patterns-X-012','02-0001-ist-ny-device');
}
