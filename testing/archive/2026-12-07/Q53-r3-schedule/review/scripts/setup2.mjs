export default async function({S,L,log}){
  const page=S.coach.page;
  async function batch(name,room,instr,fee){
    await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200);
    const bb=page.getByRole('button',{name:'Batches',exact:true}); if(await bb.count()) await bb.click();
    await page.getByRole('button',{name:'Create a batch',exact:true}).click(); await page.waitForTimeout(800);
    await page.getByLabel('Batch name',{exact:true}).fill(name); await page.getByLabel('Room or location',{exact:true}).fill(room);
    if(instr) await page.getByLabel('Instructor (optional)',{exact:true}).fill(instr);
    await page.getByLabel('Monthly fee (₹)',{exact:true}).fill(fee);
    await page.getByRole('button',{name:'Save batch',exact:true}).click(); await page.waitForTimeout(3500); log('batch '+name+': '+(await L.lines(page,/saved|batch|Instructor/i,1500)).slice(0,4).join(' | '));
  }
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Batches',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:'Back to batches'}).click().catch(()=>{});
  await batch('Sunrise Under-10','Studio A','Anil Instructor Test','2500');
  await batch('Saturday U12','Studio B','','3000');
  for (const [n,b] of [['Aarav Test','Sunrise Under-10'],['Kiara Test','Sunrise Under-10'],['Ria Test','Sunrise Under-10'],['Dev Test','Saturday U12']]) {
    await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
    const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click();
    await page.getByRole('button',{name:'Add a student',exact:true}).click(); await page.waitForTimeout(800);
    await page.getByLabel('Student name',{exact:true}).fill(n);
    await page.getByLabel('Guardian name',{exact:true}).fill('Guardian of '+n);
    await page.getByLabel('Guardian email',{exact:true}).fill(`qa-r3-q53-review-g-${n.split(' ')[0].toLowerCase()}@example.test`);
    const cb=page.getByRole('checkbox',{name:new RegExp(b)}).first(); if(await cb.count()) await cb.click(); else log('no checkbox for '+b);
    await page.getByRole('button',{name:'Save student',exact:true}).click();
    await page.getByRole('button',{name:'View profile for '+n,exact:true}).waitFor({timeout:25000}); log('student '+n);
  }
  await L.shot(page,'setup','roster');
}
