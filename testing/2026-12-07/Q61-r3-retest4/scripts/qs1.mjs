// coach: Start with one class: name from q.cls, first names from q.names (comma)
export default async function({page,L,log,q}){
  await page.getByLabel('Class name',{exact:true}).fill(q.get('cls')||'Clay Juniors');
  await page.getByLabel(/Start time today/).fill(q.get('start')||'17:00');
  await page.getByLabel('First names, one per line').fill((q.get('names')||'Ria Test,Aarav Test,Kiara Test').split(',').join('\n'));
  await L.shot(page,'setup-coach','03-quickstart');
  await page.getByRole('button',{name:'Create my class',exact:true}).click(); await page.waitForTimeout(7000);
  await L.shot(page,'setup-coach','04-after-class'); log(await L.text(page,3500));
}
