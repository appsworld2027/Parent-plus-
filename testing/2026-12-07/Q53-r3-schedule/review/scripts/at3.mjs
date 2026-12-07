export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 await page.getByRole('button',{name:'Reopen saved attendance'}).click().catch(()=>{}); await page.waitForTimeout(1000);
 const names=await page.locator('[role=button],[role=radio],button').evaluateAll(es=>es.filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.innerText).trim()).filter(x=>/present|absent|late/i.test(x)));
 log(JSON.stringify(names.slice(0,14)));
 const click=async(n,s)=>{ const b=page.getByRole('button',{name:new RegExp(n+'.*'+s,'i')}).first(); if(await b.count()) await b.click(); else { const r=page.getByRole('radio',{name:new RegExp(n+'.*'+s,'i')}).first(); await r.click(); } };
 await click('Aarav','present'); await click('Kiara','absent'); await click('Ria','present'); await page.waitForTimeout(500);
 await H.shots(page,['core-classes-attendance-X-016'],'R01-marked');
 await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(3500);
 log((await L.text(page,2500)).split('\n').filter(l=>/saved|marked|Saved|could/i.test(l)).join(' | ')); log(ev.map(e=>e.slice(0,200)).join('\n'));
 await H.shots(page,['core-classes-attendance-X-016'],'R02-saved');
}
