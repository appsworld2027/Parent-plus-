async function markSave(S,page,absent,tag){
  await page.getByRole('button',{name:'Mark all present'}).click(); await page.waitForTimeout(500);
  for(const n of absent){ await page.locator(`xpath=//*[text()='${n}']/ancestor::div[.//*[text()='absent']][1]//*[text()='absent']`).first().click(); await page.waitForTimeout(300); }
  await page.getByRole('button',{name:'Save attendance to class'}).click(); for(let i=0;i<20;i++){await page.waitForTimeout(1000); if(!/Please wait/.test(await S.L.texts(page)))break;}
  await S.L.shot(page,'attendance-patterns-Q42-setup','class-'+tag);
}
export default async function(S,log,args){
  const L=S.L; const page=S.pages.owner.page;
  const ALL=[['07:00',['Aarav Test','Kiara Test','Meera Test'],false],['09:00',['Aarav Test','Meera Test'],true],['11:00',['Aarav Test','Kiara Test','Meera Test'],true],['13:00',['Aarav Test','Kiara Test','Meera Test'],true]];
  const plan=ALL.filter(x=>args.includes(x[0])).map(x=>[x[0],x[1],args.includes('create')&&x[2]]);
  for(const [t,abs,create] of plan){
    await L.home(page); await page.getByRole('tab',{name:/Schedule/}).click(); await L.settle(page); await page.waitForTimeout(1500);
    if(create){
      await page.getByRole('button',{name:'Add a class'}).click(); await page.waitForTimeout(2000);
      await page.locator('select').first().selectOption({label:'Q42 Art Sunday'});
      await page.getByLabel('Start date (YYYY-MM-DD)').fill('2026-12-06'); await page.getByLabel('Start time (HH:MM, 24 hour)').fill(t); await page.getByLabel('End time (HH:MM, 24 hour)').fill(t.replace(/^(\d\d)/,(m)=>String(+m+1).padStart(2,'0')));
      await page.getByRole('button',{name:'Save class'}).click(); await page.waitForTimeout(5000);
    }
    await page.getByText('Sun, 6 Dec',{exact:true}).first().click(); await page.waitForTimeout(2000);
    await page.getByRole('button',{name:'Attendance for Q42 Art Sunday at '+t}).last().click(); await page.waitForTimeout(3500);
    log('CLASS',t,(await L.texts(page,700)).slice(150,700));
    await markSave(S,page,abs,'2026-12-06-'+t.replace(':',''));
    log('AFTER',t,(await L.texts(page,700)).slice(150,700));
  }
  log(JSON.stringify(page.__log));
}
