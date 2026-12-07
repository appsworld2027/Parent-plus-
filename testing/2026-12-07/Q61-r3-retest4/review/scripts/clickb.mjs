export default async function({page,L,log,q}){ await page.getByRole('button',{name:q.get('b')}).first().click(); await page.waitForTimeout(1500); log(JSON.stringify(await L.buttons(page))); }
