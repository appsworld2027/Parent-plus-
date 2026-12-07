export default async function(S,log){ const L=S.L; const pp=S.pages.parent.page;
 await pp.context().grantPermissions(['notifications'],{origin:L.BASE});
 const net=[]; pp.on('response',r=>{ if(/push|subscri|notify/i.test(r.url())) net.push(r.status()+' '+r.request().method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,70)); });
 await pp.goto(L.BASE+'/parent'); await pp.waitForTimeout(9000);
 const seg=async()=>{const t=await L.texts(pp,9000); const i=t.indexOf('Get alerts from your coach'); return t.slice(i,i+350)};
 log('BEFORE',await seg()); await L.shot(pp,'web-push-X-001','01-parent-home-card');
 log('SW support',await pp.evaluate(()=>[('serviceWorker' in navigator),('PushManager' in window),Notification.permission]));
 const t0=Date.now(); await pp.getByRole('button',{name:'Turn on notifications'}).dblclick(); await pp.waitForTimeout(800); log('DURING',await seg());
 await pp.waitForTimeout(12000); log('AFTER ms',Date.now()-t0,await seg(),'NET',JSON.stringify(net)); await L.shot(pp,'web-push-X-002','01-after-turn-on');
 log(JSON.stringify(pp.__log).slice(0,800)); }
