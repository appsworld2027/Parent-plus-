export default async function({page,L,log}){
  await page.getByLabel('Your name',{exact:true}).fill('Meera Test'); await page.getByLabel('Academy name',{exact:true}).fill('Fictional R3 Q59 Studio');
  await page.getByRole('button',{name:'Create my workspace',exact:true}).click(); await L.waitToday(page); log('onboarded');
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(600); await page.getByText('Profile and verification',{exact:true}).first().click(); await page.waitForTimeout(3500);
  log((await L.text(page,1500)).replace(/\n+/g,' | ')); log((await page.locator('button,input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder||'').trim().slice(0,40)))).join(' | '));
  await L.shot(page,'explore','profile-unverified');
}
