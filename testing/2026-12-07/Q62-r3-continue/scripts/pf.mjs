export default async function({S,L,log}){ const page=S.parent.page;
 await page.getByLabel('Your parent name',{exact:true}).fill('Priya Q62 Test'); await page.getByLabel('Family name',{exact:true}).fill('Q62 Test Family');
 await page.getByRole('button',{name:'Create my family workspace',exact:true}).click(); await page.waitForTimeout(6000);
 log((await L.text(page,800)).replace(/\n+/g,' | ')); log(JSON.stringify(await L.buttons(page)));
}
