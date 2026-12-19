export default async function({page,L,log}){
  const p=page; await p.addInitScript(()=>{ window.open=(u)=>{ (window.__opened=window.__opened||[]).push(String(u)); return null; }; });
  await L.shiftClock(p,'2026-12-15T10:00:00+05:30'); await p.reload({waitUntil:'domcontentloaded'}); await p.waitForTimeout(8000);
  const vals=[['+910000000001','ACCEPT'],['+10000000','ACCEPT'],['+100000000000000','ACCEPT'],['+1000000','REJECT'],['+1000000000000000','REJECT'],['0000000001','REJECT'],['+91abcde','REJECT'],['','REJECT']];
  let k=0;
  for(const [v,exp] of vals){ k++;
    const bs=p.getByRole('button',{name:'Back to students',exact:true}); if(await bs.count()) await bs.first().click().catch(()=>{}); await p.waitForTimeout(500);
    await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(1500); const sb=p.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{}); await p.waitForTimeout(600);
    await p.getByRole('button',{name:'View profile for Kiara Test',exact:true}).click(); await p.waitForTimeout(2500);
    await p.getByRole('button',{name:'Edit student details',exact:true}).click(); await p.waitForTimeout(1200);
    if(k===1) log('edit fields '+JSON.stringify(await p.locator('input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||'?').slice(0,30)))));
    await p.getByLabel('Guardian phone',{exact:true}).fill(v); await p.getByRole('button',{name:/^Save/}).first().click(); await p.waitForTimeout(3500);
    const msg=(await L.lines(p,/saved|valid|phone|number|could not/i,3000)).slice(0,3).join(' | ');
    await L.openInv(p,'Kiara Test'); await p.evaluate(()=>{window.__opened=[];});
    const b=p.getByRole('button',{name:'Remind parent on WhatsApp',exact:true}); if(await b.count()) await b.click(); await p.waitForTimeout(2500);
    const op=await p.evaluate(()=>window.__opened||[]); const note=(await L.lines(p,/WhatsApp|number|phone|valid/i,3000)).filter(x=>!/^Remind parent/.test(x)).slice(0,2).join(' | ');
    log(`PHONE "${v}" expect ${exp}: save-msg="${msg}" opened=${op[0]?op[0].split('?')[0]:'none'} note="${note}"`);
    if(['+10000000','+1000000','+91abcde',''].includes(v)) await L.shot(p,'fee-reminders-X-00'+(exp==='ACCEPT'?'4':'3'),'phone-'+(v.replace(/\W/g,'')||'empty'));
  }
}
