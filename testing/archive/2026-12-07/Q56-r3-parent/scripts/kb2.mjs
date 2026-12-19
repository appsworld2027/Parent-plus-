export default async function({parent:page,L,log,q}){
  log(JSON.stringify(await page.evaluate(()=>{ const out=[]; for(const t of ['Thank you','Helpful','Running late','Refresh attendance','Mark as read','Send message']){ const e=[...document.querySelectorAll('[role=button],button')].find(x=>(x.getAttribute('aria-label')||x.innerText||'').trim()===t); out.push([t,e?e.tagName+' tabindex='+e.getAttribute('tabindex')+' disabled='+e.getAttribute('aria-disabled'):'missing']); } return out; })));
  // press Tab 60 times and list unique focus names
  await page.evaluate(()=>{ document.activeElement.blur(); }); const seen=[]; for(let i=0;i<80;i++){ await page.keyboard.press('Tab'); const n=await page.evaluate(()=>(document.activeElement.getAttribute('aria-label')||document.activeElement.innerText||document.activeElement.tagName).trim().replace(/\s+/g,' ').slice(0,28)); if(!seen.includes(n)) seen.push(n); }
  log('unique focus stops: '+JSON.stringify(seen));
}
