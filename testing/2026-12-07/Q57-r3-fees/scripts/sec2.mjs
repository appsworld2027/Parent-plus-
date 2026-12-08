export default async function({page,L,log}){
  const p=page; let dlg=0; p.on('dialog',d=>{dlg++; d.dismiss().catch(()=>{});}); await p.addInitScript(()=>{ window.open=(u)=>{ (window.__opened=window.__opened||[]).push(String(u)); return null; }; });
  const vals=[['<script>alert(1)</script>','xss'],["' OR 1=1 --",'sqli'],['9'.repeat(5000),'long5000'],['+919000057003','restore']];
  let k=0;
  for(const [v,tag] of vals){ k++;
    const bs=p.getByRole('button',{name:'Back to students',exact:true}); if(await bs.count()) await bs.first().click().catch(()=>{}); await p.waitForTimeout(500);
    await p.getByRole('tab',{name:'Students',exact:true}).click(); await p.waitForTimeout(1500); const sb=p.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click().catch(()=>{}); await p.waitForTimeout(600);
    await p.getByRole('button',{name:'View profile for Kiara Test',exact:true}).click(); await p.waitForTimeout(2500);
    await p.getByRole('button',{name:'Edit student details',exact:true}).click(); await p.waitForTimeout(1200);
    await p.getByLabel('Guardian phone',{exact:true}).fill(v); await p.getByRole('button',{name:/^Save/}).first().click(); await p.waitForTimeout(3500);
    const msg=(await L.text(p,800)).replace(/\n/g,' | ').slice(0,260); const hs=await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
    log(`PHONE ${tag}: dialogs=${dlg} hscroll=${hs} msg=${msg}`); await L.shot(p,'fee-reminders-X-006','0'+k+'-'+tag);
  }
  await L.openFees(p); await p.getByRole('button',{name:'Overdue · all months',exact:true}).click().catch(()=>{}); await p.waitForTimeout(2500); await p.getByRole('button',{name:/Open invoice for Kiara Test/}).first().click().catch(()=>{}); await p.waitForTimeout(2500); log('invoice page after: '+(await L.text(p,900)).replace(/\n/g,' | ').slice(60,300)+' dialogs='+dlg);
}
