export default async function(S,log){ const L=S.L,pp=S.pages.parent.page; const urls=new Set(); const h=r=>{ if(/rest\/v1|functions/.test(r.url())) urls.add(r.method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').split('?')[0]); }; pp.on('request',h);
 await pp.goto(L.BASE+'/parent'); await pp.waitForTimeout(9000); pp.off('request',h); log('URLS',JSON.stringify([...urls]));
 await pp.route(/feedback/i, r=>r.fulfill({status:500,body:'{"message":"injected"}'}));
 await pp.goto(L.BASE+'/parent'); await pp.waitForTimeout(10000); const t=await L.texts(pp,6000); const i=t.indexOf('From coaches'); log('FAIL',t.slice(0,200),'...',i<0?'(no From coaches)':t.slice(i,i+500)); await L.shot(pp,'child-progress-timeline-X-006','01-feed-load-failure');
 await pp.unroute(/feedback/i);
 // second parent device in another time zone, at 00:05 IST next day
 const o=await S.mk('parentNY',{tz:'America/New_York'}); const p2=o.page; await p2.clock.install({time:new Date('2026-12-06T18:35:00Z')});
 await p2.goto(L.BASE+'/parent'); await p2.waitForTimeout(3000); await p2.getByLabel('Email address').fill(S.email.parent); await p2.getByLabel('Password',{exact:true}).fill(S.pw.parent); await p2.getByRole('button',{name:'Sign in',exact:true}).click(); await p2.waitForTimeout(12000);
 const t2=await L.texts(p2,6000); log('NY',t2.slice(0,300),'...',t2.slice(t2.indexOf('From coaches'),t2.indexOf('From coaches')+400)); await L.shot(p2,'child-progress-timeline-X-008','01-ny-tz-0005-ist');
 log(JSON.stringify(p2.__log).slice(0,500)); }
