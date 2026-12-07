export default async function(S,log){ const L=S.L,page=S.pages.owner.page; const t=await L.texts(page,8000); const i=t.indexOf('Who should receive this?'); log(t.slice(i,i+1200));
 log('BTN',JSON.stringify(await page.getByRole('button').evaluateAll(b=>b.map(x=>x.getAttribute('aria-label')||x.innerText).slice(-15))));
 log('CB',JSON.stringify(await page.getByRole('checkbox').evaluateAll(b=>b.map(x=>[x.getAttribute('aria-label')||x.innerText,x.getAttribute('aria-checked')]))));}
