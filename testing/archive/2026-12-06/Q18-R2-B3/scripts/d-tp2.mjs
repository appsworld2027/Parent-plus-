export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 const seg=async(n=900)=>{const t=await L.texts(page,20000); const i=t.indexOf('Teaching path'); return i<0?'(no Teaching path)':t.slice(i,i+n)};
 const B=n=>page.getByRole('button',{name:n,exact:true});
 const net=[]; page.on('response',r=>{ if(/teaching|path/i.test(r.url())) net.push(r.status()+' '+r.request().method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,60)); });
 await page.getByLabel('Stage 1 name').fill('Will master colour mixing by age 6'); await B('Approve path').click(); await page.waitForTimeout(1500); log('PROMISE',await seg(500)); await L.shot(page,'teaching-path-CP3.2-N','01-promise-refused');
 await page.getByLabel('Stage 1 name').fill(''); await B('Approve path').click(); await page.waitForTimeout(1500); log('EMPTY NAME',await seg(500));
 await page.getByLabel('Stage 1 name').fill('  Getting started with colour  '); 
 await page.getByLabel('Stage 2 signs').fill(''); log('signs empty stage2'); 
 await B('Approve path').dblclick(); await page.waitForTimeout(5000); log('APPROVE',await seg(1500),'NET',JSON.stringify(net)); await L.shot(page,'teaching-path-X-002','02-approved');
 log('BTNS',JSON.stringify(await page.getByRole('button').allInnerTexts()));
}
