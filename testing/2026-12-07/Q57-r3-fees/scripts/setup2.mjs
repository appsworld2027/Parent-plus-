export default async function({page,L,log,signIn}){
  await page.getByRole('tab',{name:'Students',exact:true}).click();
  const ppl=[['Ria Test','+91 90000 57001'],['Aarav Test','+91 90000 57002'],['Kiara Test','+91 90000 57003'],['Vihaan Test','+91 90000 57004']];
  for(const [n,ph] of ppl){
    await page.getByRole('button',{name:'Students',exact:true}).click().catch(()=>{});
    await page.getByRole('button',{name:'Add a student',exact:true}).click();
    await page.getByLabel('Student name',{exact:true}).fill(n);
    await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of '+n);
    await page.getByLabel('Guardian email',{exact:true}).fill(`qa-r3-q57-g-${n.split(' ')[0].toLowerCase()}@example.test`);
    await page.getByLabel('Guardian phone',{exact:true}).fill(ph);
    await page.getByRole('button',{name:'Clay Juniors'}).first().click().catch(()=>{});
    await page.getByRole('button',{name:'Save student',exact:true}).click();
    await page.getByRole('button',{name:'View profile for '+n,exact:true}).waitFor({timeout:30000}).catch(e=>log('wait fail '+n));
    log('added '+n);
  }
  await L.shot(page,'setup','roster'); log((await L.text(page,1500)));
}
