// Students -> child -> Connect this parent: create invitation, capture the copied message (clipboard stub), overlay it for the screenshot (QA overlay, labelled)
export default async function({page,L,log,q}){
  const child=q.get('child');
  { const b=page.getByRole('button',{name:'Back to students',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1500);
  const sb=page.getByRole('button',{name:'Students',exact:true}); if(await sb.count()) await sb.click(); await page.waitForTimeout(800);
  const bb=page.getByRole('button',{name:'Back to batches',exact:true}); if(await bb.count()){ await bb.click(); await page.waitForTimeout(800); }
  await page.getByRole('button',{name:'View profile for '+child,exact:true}).click().catch(async()=>{ await page.getByRole('button',{name:'Open batch Clay Juniors',exact:true}).click(); await page.waitForTimeout(1500); await page.getByRole('button',{name:'View profile for '+child,exact:true}).click(); }); await page.waitForTimeout(2500);
  await page.getByLabel('Invitation guardian email',{exact:true}).fill(L.emailFor(q.get('g')));
  await page.getByRole('checkbox',{name:'I checked the intended guardian email',exact:true}).click();
  await page.getByRole('button',{name:'Create Parent invitation',exact:true}).click();
  const code=page.getByLabel('Parent invitation code',{exact:true}); await code.waitFor({timeout:40000}); const c=(await code.innerText()).trim();
  await page.evaluate(()=>{ window.__clip=null; navigator.clipboard.writeText=async t=>{ window.__clip=t; }; }); await page.getByRole('button',{name:/Copy Parent invitation/}).click(); await page.waitForTimeout(800);
  const m=(await page.evaluate(()=>window.__clip)).replace(c,'<CODE>'); log('message: '+m);
  await page.evaluate(([m,c])=>{ const d=document.createElement('div'); d.style.cssText='position:fixed;left:6px;right:6px;bottom:90px;z-index:99999;background:#fff;color:#000;border:3px solid #c00;padding:8px;font:13px sans-serif'; d.textContent='QA OVERLAY (text captured from the Copy invitation button): '+m; document.body.appendChild(d); },[m,c]);
  await L.shot(page,'FIX-6101',q.get('step')); 
  log('names coach: '+/Meena Coach Test/.test(m)+' studio: '+/Fictional R3 Q66 Studio/.test(m)+' "Your coach": '+/Your coach/.test(m));
}
