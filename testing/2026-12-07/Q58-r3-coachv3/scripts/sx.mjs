export default async function({coach:page,log}){
  const dlg=[]; page.on('dialog',d=>{dlg.push(d.message()); d.dismiss().catch(()=>{});});
  await page.getByRole('tab',{name:'Today',exact:true}).click({timeout:5000}).catch(()=>{});
  const box=page.getByTestId('add-own-slot'); await box.scrollIntoViewIfNeeded({timeout:8000});
  const d=new Date(Date.now()+86400000+19800000).toISOString().slice(0,10);
  const tries=[['xss','<script>alert(1)</script><img src=x onerror=alert(2)>','09:00','09:30'],['sql',"' OR 1=1 --",'10:00','10:30'],['big','x'.repeat(5000),'11:00','11:30'],['x120','y'.repeat(120),'12:00','12:30'],['x121','z'.repeat(121),'13:00','13:30']];
  for(const [n,p,s,e] of tries){ for(const [l,v] of [['Date',d],['Start',s],['End',e],['Where or what',p]]) await box.getByLabel(l,{exact:true}).fill(v,{timeout:8000});
    await box.getByRole('button',{name:'Add to My Week'}).click({timeout:8000}); await page.waitForTimeout(3000);
    const t=await box.innerText(); log(n+' -> '+t.split('\n').filter(l=>/Added to My Week|Say where|Could not add|Enter a date|end must/.test(l)).join(' | ')+' | dialogs '+dlg.length);
    await page.screenshot({path:`../screenshots/coach-v3-schedule-post-Q7-005--${n}.png`}); }
  const t=await page.evaluate(()=>document.body.innerText); log('items: '+t.split('\n').filter(l=>/script|OR 1=1|yyyy/.test(l)).map(l=>l.slice(0,90)).join(' || '));
  log('dialogs '+JSON.stringify(dlg));
}
