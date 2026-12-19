export default async function(S,log){ const L=S.L,page=S.pages.owner.page; const B=n=>page.getByRole('button',{name:n,exact:true});
 await page.getByLabel('Stage 1 name').fill('Getting started');
 await page.getByLabel('Stage 2 activities').fill('Wheel practice, step by step.'); await page.getByLabel('Stage 3 activities').fill('Children show one piece they made.');
 await page.waitForTimeout(1000);
 await B('Approve path').click(); await page.waitForTimeout(3000); let t=await L.texts(page,20000); log('ONE CLICK after 1s', t.slice(t.indexOf('Teaching path'),t.indexOf('Teaching path')+250));
 await L.shot(page,'teaching-path-X-012','01-single-click-after-edit');
 if(await B('Approve path').count()){ await B('Approve path').click(); await page.waitForTimeout(4000); t=await L.texts(page,20000); log('SECOND CLICK', t.slice(t.indexOf('Teaching path'),t.indexOf('Teaching path')+400)); await L.shot(page,'teaching-path-SC-015','01-v2-approved'); }
}
