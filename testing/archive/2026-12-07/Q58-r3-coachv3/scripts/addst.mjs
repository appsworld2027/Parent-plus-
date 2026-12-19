export default async function({coach:page,L,log,q}){
  await page.getByRole('button',{name:'Back to students'}).click().catch(()=>{}); await page.waitForTimeout(1500);
  for(const n of JSON.parse(q.get('n'))){
    await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(800);
    await page.getByLabel('Student name',{exact:true}).fill(n);
    const cb=page.getByRole('checkbox',{name:/Q58 Clay Juniors/}).first(); if(await cb.count()) await cb.click();
    await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(3000);
    log(n+': '+(await L.lines(page,/Student saved|could not|already/i,9000)).slice(0,2).join('|'));
  }
  log(JSON.stringify((await L.buttons(page)).filter(b=>/View profile/.test(b))));
}
