import fs from 'fs';
const F='/tmp/claude-0/s/934626150196/scratchpad/r3/sx2.log'; const w=m=>fs.appendFileSync(F,new Date().toISOString().slice(11,19)+' '+m+'\n');
export default async function({coach:page,log}){
  try{
  const dlg=[]; page.on('dialog',d=>{dlg.push(d.message()); d.dismiss().catch(()=>{});});
  const box=page.getByTestId('add-own-slot'); w('start');
  await box.scrollIntoViewIfNeeded({timeout:8000}); w('scrolled');
  const d=new Date(Date.now()+86400000+19800000).toISOString().slice(0,10);
  const tries=[['xss','<script>alert(1)</script><img src=x onerror=alert(2)>','09:00','09:30'],['sql',"' OR 1=1 --",'10:00','10:30'],['big','x'.repeat(5000),'11:00','11:30'],['x120','y'.repeat(120),'12:00','12:30'],['x121','z'.repeat(121),'13:00','13:30']];
  for(const [n,p,s,e] of tries){ for(const [l,v] of [['Date',d],['Start',s],['End',e],['Where or what',p]]) { await box.getByLabel(l,{exact:true}).fill(v,{timeout:8000}); w('filled '+n+' '+l); }
    await box.getByRole('button',{name:'Add to My Week'}).click({timeout:8000}); w('clicked '+n); await page.waitForTimeout(3000);
    const t=await box.innerText({timeout:8000}); w(n+' -> '+t.split('\n').filter(l=>/Added to My Week|Say where|Could not add|Enter a date|end must/.test(l)).join(' | ')+' | dialogs '+dlg.length);
    await page.screenshot({path:`/tmp/claude-0/s/934626150196/scratchpad/r3/wt-Q58/testing/2026-12-07/Q58-r3-coachv3/screenshots/coach-v3-schedule-post-Q7-005--${n}.png`,timeout:15000}); w('shot '+n); }
  w('dialogs '+JSON.stringify(dlg));
  }catch(e){ w('ERR '+String(e).slice(0,200)); }
}
