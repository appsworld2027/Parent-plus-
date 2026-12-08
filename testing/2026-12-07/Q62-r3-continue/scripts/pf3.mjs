export default async function({S,L,log}){ const page=S.parent.page;
 await page.getByLabel('Child name',{exact:true}).fill('Ria Test'); await page.getByRole('button',{name:'Save child',exact:true}).click(); await page.waitForTimeout(3000); log((await L.text(page,500)).replace(/\n+/g,' | ').slice(0,200));
}
