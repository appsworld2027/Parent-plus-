export default async function(S,log){ const L=S.L,page=S.pages.owner.page; const B=n=>page.getByRole('button',{name:n,exact:true});
 const al=async()=>JSON.stringify(await page.getByRole('alert').allInnerTexts());
 const net=[]; page.on('response',r=>{ if(/teaching/i.test(r.url())) net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,50)); });
 log('ALERTS0',await al());
 await B('Describe changes to how you teach').click(); await page.waitForTimeout(1500);
 const t=await L.texts(page,20000); log('TALK2',t.slice(t.indexOf('Teaching path'),t.indexOf('Teaching path')+500));
 // use one-box route
 const box=page.getByLabel('Describe how you teach'); if(await box.count()){ await box.fill('We start with clay. Every child will master the wheel by age 7.'); await B('Draft my path').click(); await page.waitForTimeout(2500); }
 log('ALERTS after draft',await al()); const v=await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label'),e.value.slice(0,60)]).filter(x=>/Stage/.test(x[0]||''))); log('STAGES',JSON.stringify(v));
 await page.getByLabel('Stage 1 name').fill('Will master the wheel by age 7'); await page.waitForTimeout(300); log('val',await page.getByLabel('Stage 1 name').inputValue());
 await B('Approve path').click(); await page.waitForTimeout(2500); log('ALERTS promise',await al(),'NET',JSON.stringify(net)); await L.shot(page,'teaching-path-CP3.2-N','02-promise-name');
 const t2=await L.texts(page,20000); log('AFTER',t2.slice(t2.indexOf('Teaching path'),t2.indexOf('Teaching path')+600));
 if(await page.getByLabel('Stage 1 name').count()){ await page.getByLabel('Stage 1 name').fill(''); await B('Approve path').click(); await page.waitForTimeout(2000); log('ALERTS empty',await al()); await L.shot(page,'teaching-path-SC-014','01-empty-name-hosted'); }
}
