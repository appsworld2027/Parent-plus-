export default async function({S,L,log,q}){ const page=S.coach.page;
 for(const [n,room,ins,fee] of [['Sunrise Under-10','Studio A','Anil Instructor Test','800'],['Saturday U12','Studio B','','900']]){
  if(!(await page.getByLabel('Batch name',{exact:true}).count())){ const c=page.getByRole('button',{name:'Create a batch',exact:true}); if(await c.count()) await c.click(); await page.waitForTimeout(800); }
  await page.getByLabel('Batch name',{exact:true}).fill(n); await page.getByLabel('Room or location',{exact:true}).fill(room); if(ins) await page.getByLabel('Instructor (optional)',{exact:true}).fill(ins); await page.getByLabel('Monthly fee (₹)',{exact:true}).fill(fee);
  await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3000); log(n+': '+(await L.text(page,500)).replace(/\n+/g,' | ').slice(0,200));
  const b=page.getByRole('button',{name:'Back to batches'}); if(await b.count()) await b.click(); await page.waitForTimeout(1000);
 }
 // students
 await page.getByRole('button',{name:'Students',exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(1000);
 await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(1000);
 log(JSON.stringify(await page.locator('input,textarea,select,button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText||e.placeholder).trim().slice(0,50)))));
}
