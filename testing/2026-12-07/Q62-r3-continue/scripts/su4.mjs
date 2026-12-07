export default async function({S,L,log,q}){ const page=S.coach.page;
 const list=[['Aarav Test','Sunrise Under-10','aarav'],['Kiara Test','Sunrise Under-10','kiara'],['Ria Test','Sunrise Under-10','ria'],['Dev Test','Saturday U12','dev']];
 for(const [n,b,g] of list){
  if(!(await page.getByLabel('Student name',{exact:true}).count())){ await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(800); }
  await page.getByLabel('Student name',{exact:true}).fill(n); await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of '+n); await page.getByLabel('Guardian email',{exact:true}).fill(`qa-r3-q62-g-${g}@example.test`);
  await page.getByRole('checkbox',{name:b}).check(); await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(3000);
  log(n+': '+(await L.text(page,700)).replace(/\n+/g,' | ').slice(60,260));
  const bk=page.getByRole('button',{name:'Back to students'}); if(await bk.count()) await bk.click(); await page.waitForTimeout(800);
 }
}
