export default async function(S,log){ const L=S.L,p=S.pages.owner2.page,pp=S.pages.parent.page;
 await L.home(p); await p.getByRole('tab',{name:/Students/}).click(); await L.settle(p); await p.waitForTimeout(1500); await p.getByRole('button',{name:'Batches',exact:true}).click(); await p.waitForTimeout(2500);
 await p.getByRole('button',{name:'Open batch Q42 Art Sunday'}).click(); await p.waitForTimeout(5000); await L.settle(p);
 let t=await L.texts(p,20000); log('DEV2',t.slice(t.indexOf('Teaching path'),t.indexOf('Teaching path')+400)); await L.shot(p,'teaching-path-X-010','01-second-device');
 await pp.goto(L.BASE+'/parent'); await pp.waitForTimeout(20000); t=await L.texts(pp,12000); const i=t.indexOf('How your coach teaches'); log('PARENT',i<0?'(no teaching path card)':t.slice(i,i+700)); await L.shot(pp,'teaching-path-SC-044','01-parent-card-hosted');
}
