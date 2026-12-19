export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click(); await page.waitForTimeout(3500);
 const ctl=await H.controls(page); log(JSON.stringify(ctl.filter(x=>/stage|Add|Approve|Share|line|Signs|When|words|Back|Stage|What we|=/i.test(x))));
 // clear stage 2 name: find inputs
 const inp=await page.locator('input,textarea').evaluateAll(es=>es.filter(e=>e.offsetParent).map((e,i)=>[i,e.tagName,(e.getAttribute('aria-label')||'').slice(0,40),(e.value||'').slice(0,30)]));
 log(JSON.stringify(inp));
}
