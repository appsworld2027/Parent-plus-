export default async function({page,L,log,q}){ await page.getByRole('button',{name:'Remove device draft'}).click(); await page.waitForTimeout(1500); log(JSON.stringify(await L.buttons(page))); }
