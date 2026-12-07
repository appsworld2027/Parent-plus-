export default async function({parent:page,L,log}){ await page.reload({waitUntil:'networkidle'}); await page.waitForTimeout(4000); log((await L.text(page,200)).replace(/\n+/g,' / ')); }
