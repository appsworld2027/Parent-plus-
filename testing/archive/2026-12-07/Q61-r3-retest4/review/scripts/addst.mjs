// coach: Students > Add a student. q: name, g (guardian name), email, batch (checkbox name regex)
export default async function({page,L,log,q}){
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:'Add a student',exact:true}).click();
  await page.getByLabel('Student name',{exact:true}).fill(q.get('name'));
  await page.getByLabel('Guardian name',{exact:true}).fill(q.get('g')||('Guardian of '+q.get('name')));
  await page.getByLabel('Guardian email',{exact:true}).fill(q.get('email')||'');
  const cb=page.getByRole('checkbox',{name:new RegExp(q.get('batch'))}).first(); if(await cb.count()) await cb.click();
  await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(3500);
  log((await L.text(page,2500)).split('\n').filter(l=>/saved|Test|batch/i.test(l)).join(' | '));
}
