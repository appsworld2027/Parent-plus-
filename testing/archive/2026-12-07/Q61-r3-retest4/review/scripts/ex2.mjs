export default async function({page,L,log,q}){ await page.waitForTimeout(3000); log(await L.text(page,3500)); log(JSON.stringify(await L.buttons(page))); }
