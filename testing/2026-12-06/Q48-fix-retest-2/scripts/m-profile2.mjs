export default async function({page,L,log}){
  const fx=new URL('../fixtures/',import.meta.url).pathname;
  await page.getByRole('button',{name:/menu/i}).first().click().catch(async()=>page.getByText('☰').click());
  await page.waitForTimeout(1200);
  await page.getByText('Profile and verification').first().click(); await page.waitForTimeout(2500);
  await page.getByLabel('Full name').fill('Fictional Coach Q48');
  await page.getByLabel('About you').fill('Fictional clay modelling teacher for QA retest.');
  await page.getByLabel('Sports you coach').fill('Clay modelling');
  await page.getByLabel('Years of experience').fill('5');
  for (const [ph,tag] of [['+91 90000 00024','plus91'],['90000 00024','spaced']]) {
    await page.getByLabel('Phone number').fill(ph);
    await page.getByRole('button',{name:'Save profile'}).click(); await page.waitForTimeout(3000);
    const t=await L.text(page,700);
    log(`PHONE ${ph}: refused=${/10 digits/.test(t)} saved=${/saved/i.test(t)} :: `+t.split('\n').filter(l=>/saved|digits|Could not|phone/i.test(l)).join(' | '));
    log('SHOT '+await L.shot(page,'QA-DEF-2404',tag));
  }
  // reload to see stored value
  // 2405
  const attach=async(file,btn)=>{ const [fc]=await Promise.all([page.waitForEvent('filechooser',{timeout:8000}),page.getByText(btn).first().click()]); await fc.setFiles(file); await page.waitForTimeout(4000); };
  const reqs=[]; page.on('request',r=>{ if(/register_provider_document/.test(r.url())) reqs.push(r.url()); });
  await attach(fx+'not-an-image.png','Attach photo ID');
  let t=await L.text(page,900);
  log('BADFILE: '+t.split('\n').filter(l=>/JPG|attached|Photo ID|Could not/i.test(l)).join(' | ')+' register_calls='+reqs.length);
  log('SHOT '+await L.shot(page,'QA-DEF-2405','bad-file'));
  await attach(fx+'real.png','Attach photo ID');
  t=await L.text(page,900);
  log('GOODFILE: '+t.split('\n').filter(l=>/JPG|attached|Photo ID|Could not/i.test(l)).join(' | ')+' register_calls='+reqs.length);
  log('SHOT '+await L.shot(page,'QA-DEF-2405','real-png'));
}
