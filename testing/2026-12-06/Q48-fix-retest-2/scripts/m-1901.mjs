export default async function({page,L,log}){
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Attendance for Clay Juniors at 16:00'}).click(); await page.waitForTimeout(3000);
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('button,[role=checkbox],[role=radio]')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim().slice(0,50)))));
  const reqs=[]; page.on('request',r=>{ if(/rpc\//.test(r.url())&&/attend/i.test(r.url())&&r.method()==='POST') reqs.push(r.url().split('/').pop()); });
  const m=page.locator('[aria-label="Ria Sen: present"]');
  log('ria present btn count '+await m.count());
  if(await m.count()) await m.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:/Save attendance to class/i}).first().click(); await page.waitForTimeout(3000);
  const t=await L.text(page,3000); log(t.split('\n').filter(l=>/Not marked|saved|Draft|Save|marked/i.test(l)).join(' | ')); log('rpc calls='+JSON.stringify(reqs));
  log('SHOT '+await L.shot(page,'QA-DEF-1901','partial-save'));
}
