export default async function({page,L,log,q}){ await page.waitForTimeout(500); log(await L.shot(page,q.get('id'),q.get('step'))); }
