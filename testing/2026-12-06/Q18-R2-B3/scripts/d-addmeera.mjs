export default async function(S,log){ const L=S.L,page=S.pages.owner.page;
 await page.getByLabel('Student name').fill('Meera Test'); await page.getByLabel('Age (optional)').fill('8');
 await page.getByLabel('Guardian name').fill('Sunita Test'); await page.getByLabel('Guardian email').fill('qa-q37-1530-guardian@example.test'); await page.getByLabel('Guardian phone').fill('9876500042');
 await page.getByText('Q42 Art Sunday').last().click(); await page.waitForTimeout(500);
 await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(5000);
 log(await L.texts(page,800)); log(JSON.stringify(page.__log)); }
