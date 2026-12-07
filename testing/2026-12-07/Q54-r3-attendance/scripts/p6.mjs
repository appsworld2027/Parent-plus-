export default async function({getPage,L,log}){ const page=await getPage('parent'); await page.waitForTimeout(1500);
 log((await L.text(page,3000)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.btns(page))); await L.shot(page,'p6','parent-home'); }
