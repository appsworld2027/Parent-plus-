export default async function({page,L,log,q}){ await page.unrouteAll({behavior:'ignoreErrors'}); await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); log('reloaded ok'); }
