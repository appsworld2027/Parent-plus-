export default async function({page,L,log}){
  const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Settings and account'); await page.getByRole('button',{name:'Settings',exact:true}).first().click(); await page.waitForTimeout(1200);
  const b=page.getByRole('button',{name:'Sign out of all devices',exact:true}).first(); await b.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  const inside=await page.evaluate(()=>{ const d=document.querySelector('[role=dialog],[aria-modal=true]'); return !!d&&d.contains(document.activeElement); });
  const seq=[]; for(let i=0;i<6;i++){ await page.keyboard.press('Tab'); seq.push(await page.evaluate(()=>{ const d=document.querySelector('[role=dialog],[aria-modal=true]'); const e=document.activeElement; return (d&&d.contains(e)?'in:':'OUT:')+(e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,18); })); }
  out('focus-in-dialog-on-open',inside); out('tab-cycle-in-dialog',seq.join(' > '));
  await page.keyboard.press('Escape'); await page.waitForTimeout(600);
  out('focus-after-close',await page.evaluate(()=>{ const e=document.activeElement; return (e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,40); }));
  await L.cshot(page,'focus-return');
}
