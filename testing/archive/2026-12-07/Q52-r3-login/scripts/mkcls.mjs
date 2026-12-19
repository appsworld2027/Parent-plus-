export default async function({page,L,log,q}){
  for(const d of (q.get('dates')||'').split(',')){
    await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1800);
    await page.getByRole('button',{name:/Add a class/}).first().click(); await page.waitForTimeout(1200);
    await page.getByText('Q52 Clay Juniors',{exact:true}).first().click().catch(()=>{});
    await page.getByLabel('Start date (YYYY-MM-DD)',{exact:true}).fill(d); await page.getByLabel('Start time (HH:MM, 24 hour)',{exact:true}).fill(q.get('t')||'17:30'); await page.getByLabel('End time (HH:MM, 24 hour)',{exact:true}).fill(q.get('t2')||'18:30'); await page.getByLabel('Class room or location',{exact:true}).fill('Studio A');
    await page.getByRole('button',{name:'Save class',exact:true}).click(); await page.waitForTimeout(3500); log(d+': '+(await L.text(page,500)).replace(/\n+/g,' | ').slice(0,260));
  }
}
