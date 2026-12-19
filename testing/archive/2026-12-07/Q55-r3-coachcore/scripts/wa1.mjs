const {sess,tab}=await import('./s.mjs?'+Date.now());
export default async function(env){ const {L,log}=env; const opened=[];
  const {page,ctx}=await sess(env,'coach',{pre:async(p,c)=>{ await c.route(/wa\.me|whatsapp\.com/,r=>{opened.push(decodeURIComponent(r.request().url())); r.abort(); }); await p.addInitScript(()=>{ const o=window.open; window.__open=[]; window.open=(...a)=>{ window.__open.push(String(a[0])); return null; }; }); await p.clock.install({time:new Date('2026-12-15T10:00:00+05:30')}); }});
  await tab(page,'Fees'); await page.waitForTimeout(4000);
  log('page date: '+await page.evaluate(()=>new Date().toISOString()));
  log('today in app: '+(await L.lines(page,/Overdue \(this month\)/)).join('|'));
  await page.getByRole('button',{name:'Open invoice for Ria Test'}).click(); await page.waitForTimeout(3000);
  log((await L.text(page,4000)).split('\n').slice(4,40).join('|'));
  log(JSON.stringify((await L.buttons(page)).filter(x=>/WhatsApp|remind|receipt|Share|Record/i.test(x))));
  const b=page.getByRole('button',{name:'Remind parent on WhatsApp'}); log('remind btn count='+await b.count());
  if(await b.count()){ await L.shot(page,'core-whatsapp-share-X-014','00-remind-button'); await b.click(); await page.waitForTimeout(3000); log('window.open calls: '+JSON.stringify(await page.evaluate(()=>window.__open))); log('routed wa urls: '+JSON.stringify(opened)); log((await L.lines(page,/phone|number|reminder/i)).join('|').slice(0,300)); await L.shot(page,'core-whatsapp-share-X-016','01-after-remind'); }
}
