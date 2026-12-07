const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const opened=[];
  const {page,ctx}=await sess(env,'coach',{pre:async(p,c)=>{ await c.route(/wa\.me|whatsapp\.com/,r=>{opened.push(decodeURIComponent(r.request().url())); r.abort(); }); await p.addInitScript(()=>{ window.__open=[]; window.open=(...a)=>{ window.__open.push(String(a[0])); return null; }; }); }});
  await tab(page,'Fees'); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Open invoice for Ria Test'}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Record manual payment'}).click(); await page.waitForTimeout(2000);
  await page.getByLabel('Amount received (₹)').fill('500'); await page.getByRole('button',{name:'Review manual payment'}).click(); await page.waitForTimeout(2500);
  log((await L.lines(page,/Confirm|confirm|₹500/)).join('|').slice(0,400)); log(JSON.stringify((await L.buttons(page)).filter(x=>/Confirm|Keep|Save/i.test(x))));
  const c=page.getByRole('button',{name:/Confirm/}).first(); if(await c.count()) await c.click(); await page.waitForTimeout(6000);
  log(JSON.stringify((await L.buttons(page)).filter(x=>/WhatsApp|Share|receipt/i.test(x))));
  const w=page.getByRole('button',{name:'Send receipt on WhatsApp'}); if(await w.count()){ await w.scrollIntoViewIfNeeded(); await L.shot(page,'core-whatsapp-share-X-024','01-receipt-whatsapp-button'); await w.click(); await page.waitForTimeout(2500); log('window.open: '+JSON.stringify(await page.evaluate(()=>window.__open))); log('routed: '+JSON.stringify(opened)); }
}
