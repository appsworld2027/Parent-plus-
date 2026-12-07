export async function discard(page){ const d=page.getByRole('button',{name:'Discard changes',exact:true}); if(await d.count()){ await d.click(); await page.waitForTimeout(600);} }
export async function goStudents(page,sub='Students'){
  for(let i=0;i<3;i++){ const bk=page.getByRole('button',{name:/^Back to (students|batches)$/}); if(await bk.count()){ await bk.first().click().catch(()=>{}); await page.waitForTimeout(500); await discard(page);} }
  await page.getByRole('tab',{name:'Students',exact:true}).click({timeout:8000}).catch(async()=>{await discard(page); await page.getByRole('tab',{name:'Students',exact:true}).click();}); await page.waitForTimeout(1200);
  const sb=page.getByRole('button',{name:sub,exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(600); }
export async function addStudent(page,n,{batches=['Clay Juniors'],phone='',age='',gname}={}){
  await goStudents(page); await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(600);
  await page.getByLabel('Student name',{exact:true}).fill(n); if(age) await page.getByLabel('Age (optional)',{exact:true}).fill(age);
  await page.getByLabel('Guardian name',{exact:true}).fill(gname??('Guardian of '+n)); if(phone) await page.getByLabel('Guardian phone',{exact:true}).fill(phone);
  for(const b of batches) await page.getByText(new RegExp(b)).last().click();
  await page.getByRole('button',{name:'Save student',exact:true}).click(); await page.waitForTimeout(2500);
}
export async function today(page){ await discard(page); await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(1500); }
