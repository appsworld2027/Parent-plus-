import fs from 'node:fs';
export default async function({S,page,L,log}){
  const T=await import('./tl.mjs?v='+Date.now()); const LL=await import('./ll.mjs?v='+Date.now());
  const axe=fs.readFileSync('/home/user/Parent-plus-/node_modules/axe-core/axe.min.js','utf8');
  const runAxe=async(p,tag)=>{ await p.evaluate(axe); const r=await p.evaluate(async()=>{ const x=await window.axe.run(document,{resultTypes:['violations']}); return x.violations.map(v=>v.id+':'+v.impact+':'+v.nodes.length); }); log('axe '+tag+': '+(r.join(', ')||'none')); };
  // inbox probes inert
  await page.getByRole('button',{name:/^Menu/}).first().click().catch(()=>{}); await page.waitForTimeout(600); await page.getByText('Trials',{exact:true}).first().click(); await page.waitForTimeout(4000);
  let d=0; page.on('dialog',async x=>{d++; await x.dismiss();}); const t=await L.text(page,20000); log('inbox shows probe text inert: script='+t.includes('<script>alert(1)</script>')+' img='+t.includes('<img src=x')+' imgs='+await page.locator('img[src="x"]').count()+' dialogs='+d);
  await page.getByText('<script>alert(1)</script>',{exact:false}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'coach-plus-trial-waitlist-X-006','02-coach-inbox-inert'); await L.shot(page,'coach-plus-trial-waitlist-X-021','01-coach-inbox');
  await runAxe(page,'inbox');
  await T.toBatch(page); await runAxe(page,'trial card'); 
  // keyboard on trial card
  await page.getByRole('button',{name:'Add a trial request',exact:true}).focus(); const order=[]; await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  for(let i=0;i<6;i++){ await page.keyboard.press('Tab'); order.push(await page.evaluate(()=>{const e=document.activeElement; return (e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,24);})); }
  log('after Enter on Add: tab order '+order.join(' > ')); await page.getByLabel('Trial child name',{exact:true}).focus(); await page.keyboard.type('q59 Keyboard Kid'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter'); await page.waitForTimeout(4000);
  log('keyboard-only save: '+(await T.card(page)).includes('q59 Keyboard Kid · New request')); await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'trial-requests-X-030','01-keyboard-saved'); await L.shot(page,'coach-plus-trial-waitlist-X-026','01-keyboard');
  await page.getByRole('button',{name:'Propose a time for q59 Keyboard Kid',exact:true}).focus(); const f=await page.evaluate(()=>{const e=document.activeElement; const s=getComputedStyle(e); return s.outlineStyle+' '+s.outlineWidth;}); log('focus ring on button: '+f);
  await LL.toListing(page).catch(async()=>{ await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(500); await page.getByText('Listing',{exact:true}).first().click(); await page.waitForTimeout(3000); }); await runAxe(page,'listing');
  await L.shot(page,'provider-listing-publish-X-052','01-listing-keyboard');
}
