export default async function({getPage,L,log}){ const page=await getPage('coach'); await page.waitForTimeout(2500);
 log((await L.text(page,1500)).replace(/\n+/g,' | ')); await L.shot(page,'a2','x');
 log(await page.locator('body').ariaSnapshot().then(s=>s.split('\n').slice(0,60).join('\n'))); }
