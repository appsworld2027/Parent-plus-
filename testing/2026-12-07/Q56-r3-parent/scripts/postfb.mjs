export default async function({coach:page,L,log,q}){
  const texts=JSON.parse(q.get('t')); 
  for(const text of texts){
    await page.goto(L.BASE,{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:'Post',exact:true}).waitFor({timeout:40000}); await page.getByRole('tab',{name:'Post',exact:true}).click(); await page.waitForTimeout(2000);
    await page.getByLabel('Feedback batch').selectOption({label:'Q56 Clay Juniors'}); await page.waitForTimeout(800);
    await page.getByRole('button',{name:'One child'}).click(); await page.waitForTimeout(600);
    await page.getByText('Ria Q56 Test',{exact:true}).first().click(); await page.getByLabel('Observation text').fill(text);
    await page.getByRole('button',{name:'Save feedback',exact:true}).click(); await page.waitForTimeout(3500);
    await page.getByRole('button',{name:'Review and share to Parent'}).first().click(); await page.waitForTimeout(2000);
    await page.getByRole('checkbox',{name:'I reviewed the feedback, recipients and media for parents'}).click();
    await page.getByRole('button',{name:'Share approved feedback to Parent'}).click(); await page.waitForTimeout(3500);
    log(text.slice(0,40)+' => '+(await L.lines(page,/Shared —|could not/i,9000)).slice(0,1).join('|'));
  }
}
