// staff coach writes feedback draft via Attendance > Write feedback for this class
export default async function({page,L,log,q}){
  const id='FIX-409'; { const b=page.getByRole('button',{name:/^Back to/}); if(await b.count()){ await b.first().click(); await page.waitForTimeout(1200);} }
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Attendance for Q65 Clay A at 00:30'}).click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Write feedback for this class'}).click(); await page.waitForTimeout(3000);
  log((await L.text(page,2500)).replace(/\n/g,' | ').slice(0,900)); log(JSON.stringify((await L.buttons(page)).slice(0,30)));
}
