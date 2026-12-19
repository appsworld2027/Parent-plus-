export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 await L.shot(page,'attendance-patterns-Q42-draft','01-banner-online');
 await page.getByRole('button',{name:'Resume attendance draft'}).click(); await page.waitForTimeout(4000);
 log('RESUME',(await L.texts(page,1200)).slice(100)); await L.shot(page,'attendance-patterns-Q42-draft','02-resumed');
 const save=page.getByRole('button',{name:'Save attendance to class'}); if(await save.count()){ await save.click(); for(let i=0;i<15;i++){ await page.waitForTimeout(1000); if(!/Please wait/.test(await L.texts(page)))break;} log('SAVE',(await L.texts(page,1200)).slice(100)); await L.shot(page,'attendance-patterns-Q42-draft','03-after-save'); }
 log(JSON.stringify(page.__log)); }
