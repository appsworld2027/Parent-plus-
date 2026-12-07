export default async function({page,L,log}){
 await page.getByLabel('Your name',{exact:true}).fill('Q60 Coach Test'); await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q60 Studio');
 await page.getByRole('button',{name:'Create my workspace'}).click(); await L.waitToday(page).catch(()=>{}); await page.waitForTimeout(3000);
 log((await L.text(page,3000)).replace(/\n+/g,' | ')); await L.shot(page,'setup','06-new1-today');
}
