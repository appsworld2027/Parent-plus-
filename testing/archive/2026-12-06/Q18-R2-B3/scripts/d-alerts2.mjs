export default async function(S,log){ const L=S.L,p=S.pages.owner2.page;
 await p.route(/rest\/v1\/attendance\?/, r=>r.fulfill({status:500,body:'{"message":"injected"}'}));
 await L.home(p); await L.settle(p); const t=await L.texts(p,12000); const i=t.indexOf('Attendance alerts'); log('FAIL view',i<0?'no alerts card':t.slice(i,i+300)); log('ERRS',JSON.stringify(t.match(/[^|]*(could not|Reference|PP-)[^|]*/g)));
 await L.shot(p,'attendance-patterns-X-008','01-alerts-load-failure'); await p.unrouteAll();
 const q=S.pages.ownerNY.page; log('NY page now',await L.texts(q,600)); await L.shot(q,'attendance-patterns-X-012','00-state');
}
