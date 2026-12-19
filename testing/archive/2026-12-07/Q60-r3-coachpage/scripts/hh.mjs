export async function openClass(page,L,name){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(2500);
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  const b=page.getByRole('button',{name:new RegExp(name)}).first(); if(await b.count()) { await b.click(); await page.waitForTimeout(2500); }
}
export async function openAtt(page,L){
  await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(2500);
  await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:/^Attendance for q60/}).first().click(); await page.waitForTimeout(3500);
}
