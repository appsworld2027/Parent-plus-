export default async function({page,L,log}){
  await page.getByRole('button',{name:/menu/i}).first().click().catch(async()=>page.getByText('☰').click());
  await page.waitForTimeout(1200);
  await page.getByText('Profile and verification').first().click(); await page.waitForTimeout(2500);
  log(await L.text(page,900));
  const fields=await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>(e.getAttribute('aria-label')||e.placeholder||e.name||e.type)));
  log(JSON.stringify(fields));
}
