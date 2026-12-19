export default async function({parent:page,L,log,q}){
  log(JSON.stringify(await page.evaluate(()=>{ const e=[...document.querySelectorAll('*')].find(x=>x.children.length===0&&/· sent to coach/.test(x.textContent||'')); if(!e) return 'none'; let p=e,chain=[]; for(let i=0;i<4&&p;i++){ chain.push(p.tagName+'|role='+p.getAttribute('role')+'|live='+p.getAttribute('aria-live')); p=p.parentElement; } return chain; })));
  const snap=await page.locator('body').ariaSnapshot(); const i=snap.indexOf('Updates'); log(snap.slice(i,i+1400));
}
