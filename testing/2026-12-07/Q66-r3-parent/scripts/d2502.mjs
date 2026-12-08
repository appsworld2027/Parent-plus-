// QA-DEF-2502: MODE=mark saves attendance for today's 08:00 and 09:00 classes with Aarav Test absent; MODE=dismiss dismisses
// the "Worth a kind check-in" card for Aarav Test; MODE=check (fresh browser) reads Today.
export default async function({page,L,log,q}){
  const ID='QA-DEF-2502', MODE=q.get('mode'); const ev=[]; L.trace(page,ev,/checkin|dismiss/);
  if(MODE==='mark'){
    for(const t of (q.get('times')||'08:00,09:00').split(',')){
      await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(2500);
      const back=page.getByRole('button',{name:'Back to classes'}); if(await back.count()){ await back.first().click(); await page.waitForTimeout(2000); }
      await page.getByRole('button',{name:'Attendance for Clay Twins at '+t}).click(); await page.waitForTimeout(3500);
      await page.getByRole('button',{name:'Mark all present'}).click(); await page.waitForTimeout(600);
      const btns=await L.buttons(page); if(t==='08:00') log(JSON.stringify(btns));
      // Aarav Test absent: the "absent" chip after the "Aarav Test" heading
      await page.locator('text=Aarav Test').first().locator('xpath=following::*[normalize-space(text())="absent"][1]').click(); await page.waitForTimeout(500);
      await page.getByRole('button',{name:'Save attendance to class'}).first().click(); await page.waitForTimeout(5000);
      log(t+': '+(await L.lines(page,/Attendance saved|Absent:|could not/i,2500)).slice(0,2).join(' | '));
    }
    await L.shot(page,ID,'00-marked');
  }
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(7000);
  const t=await L.text(page,8000); const i=t.indexOf('Worth a kind check-in');
  log(MODE+' today check-in section: '+(i<0?'(none)':t.slice(i,i+300).replace(/\n/g,' | ')));
  const card=page.getByText('Worth a kind check-in').first(); if(await card.count()) await card.scrollIntoViewIfNeeded();
  await L.shot(page,ID,MODE==='dismiss'?'01-before-dismiss':MODE==='check'?'03-new-session':'00b-today');
  if(MODE==='dismiss'){
    log('buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/Dismiss|check-in|Aarav/i.test(b))));
    const d=page.getByRole('button',{name:/Dismiss.*Aarav|Dismiss check-in/}).first();
    await (await d.count()? d : page.getByRole('button',{name:'Dismiss',exact:true}).last()).click(); await page.waitForTimeout(3000);
    const t2=await L.text(page,8000); const j=t2.indexOf('Worth a kind check-in'); log('after dismiss: '+(j<0?'(none)':t2.slice(j,j+300).replace(/\n/g,' | ')));
    await L.shot(page,ID,'02-after-dismiss');
  }
  log('RPC: '+ev.map(e=>e.slice(0,220)).join('\n'));
}
