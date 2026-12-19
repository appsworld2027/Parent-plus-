const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const opened=[];
  const {page,ctx}=await sess(env,'coach',{pre:async(p,c)=>{ await c.route(/wa\.me|whatsapp\.com|api\.whatsapp/,r=>{opened.push(decodeURIComponent(r.request().url())); r.abort(); }); await p.addInitScript(()=>{ window.__open=[]; const o=window.open; window.open=(...a)=>{ window.__open.push(String(a[0])); return null; }; }); }});
  await tab(page,'Fees'); await page.waitForTimeout(4000);
  await page.getByRole('button',{name:'Open invoice for Ria Test'}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Preview receipt to this family'}).click(); await page.waitForTimeout(3000);
  log(JSON.stringify((await L.buttons(page)).filter(x=>/WhatsApp|Share|receipt|Copy/i.test(x))));
  const t=await L.text(page,6000); const i=t.indexOf('Receipt'); log(t.slice(i,i+700).replace(/\n/g,'|'));
  const w=page.getByRole('button',{name:'Send receipt on WhatsApp'}); log('wa btn='+await w.count());
  if(await w.count()){ await w.scrollIntoViewIfNeeded(); await L.shot(page,'core-whatsapp-share-X-024','01-receipt-whatsapp-button'); log('init hook present='+await page.evaluate(()=>typeof window.__open)); const pops=[]; ctx.on('page',p=>pops.push(p.url())); page.on('popup',p=>pops.push('popup '+p.url())); await w.click(); await page.waitForTimeout(2500); const wo=await page.evaluate(()=>window.__open); log('popups: '+JSON.stringify(pops)); log('window.open: '+JSON.stringify(wo)); log('routed: '+JSON.stringify(opened)); await L.shot(page,'core-whatsapp-share-X-016','01-after-tap'); }
}
