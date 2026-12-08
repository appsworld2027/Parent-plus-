export default async function({parent:page,L,log,q}){
  await page.goto(L.BASE+'/parent',{waitUntil:'domcontentloaded'}); await page.getByRole('tab',{name:/Home/}).first().waitFor({timeout:40000}); await page.getByRole('tab',{name:'Parent Home',exact:true}).click(); await page.waitForTimeout(4000);
  const ev=[]; page.on('request',r=>{ if(/react_to_feedback|send_parent_signal/.test(r.url())) ev.push(r.url().split('/rpc/')[1]+' '+(r.postData()||'').match(/"(reaction_kind|signal)":"[a-z_]*"/)?.[0]); });
  await page.evaluate(()=>{ document.activeElement&&document.activeElement.blur(); window.scrollTo(0,0); });
  const order=[]; let hit=null;
  for(let i=0;i<70;i++){ await page.keyboard.press('Tab'); const d=await page.evaluate(()=>{ const e=document.activeElement; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {n:(e.getAttribute('aria-label')||e.innerText||e.tagName).trim().replace(/\s+/g,' ').slice(0,34),ol:cs.outlineStyle+' '+cs.outlineWidth,bs:cs.boxShadow!=='none'}; }); order.push(d.n); if(d.n==='Helpful'&&!hit){ hit=d; break; } }
  log('tab order to Helpful: '+order.join(' > ')); log('focus indicator on Helpful: outline='+hit?.ol+' boxShadow='+hit?.bs);
  await L.shot(page,'parent-reactions-X-016','01-focus-helpful');
  await page.keyboard.press('Enter'); await page.waitForTimeout(2500); log('Enter -> '+ev.join(' ; '));
  await page.keyboard.press('Tab'); await page.keyboard.press(' '); await page.waitForTimeout(2500); log('after Tab + Space -> '+ev.join(' ; '));
  await L.shot(page,'parent-reactions-X-016','02-after-keys');
  // quick signals by keyboard
  for(let i=0;i<12;i++){ await page.keyboard.press('Tab'); const n=await page.evaluate(()=>(document.activeElement.getAttribute('aria-label')||document.activeElement.innerText||'').trim().slice(0,20)); if(/Running late/.test(n)) break; }
  await page.keyboard.press('Enter'); await page.waitForTimeout(2500); log('quick signal via Enter: '+ev.join(' ; ')); await L.shot(page,'parent-quick-signals-X-020','03-keyboard-signal');
}
