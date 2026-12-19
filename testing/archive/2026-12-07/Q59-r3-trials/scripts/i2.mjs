export default async function({page,L,log}){
  const T=await import('./tl.mjs?v='+Date.now());
  const alerts=async()=>(await page.locator('[role=alert]').allInnerTexts()).map(a=>a.replace(/\n+/g,' ')).filter(a=>!/Signed in|connected/.test(a)).join(' || ').slice(0,200);
  await page.getByRole('button',{name:'Move q59 PN1 to Trial requests',exact:true}).click(); await page.waitForTimeout(4000); log('after move: '+await alerts()+' | PN1 move btn left='+await page.getByRole('button',{name:'Move q59 PN1 to Trial requests',exact:true}).count());
  const t=await L.text(page,6000); const i=t.indexOf('q59 PN1'); log('inbox PN1 row: '+t.slice(i-20,i+160).replace(/\n+/g,' | ')); await L.shot(page,'trial-requests-X-002-V2','00-inbox-moved'); await L.shot(page,'explore','inbox-after-move');
  // again move same -> already moved?
  // mark seen the rest
  let n=0; for(;;){ const b=page.getByRole('button',{name:/^Mark q59 .* as seen$/}).first(); if(!await b.count()||n>25) break; await b.click(); await page.waitForTimeout(1500); n++; } log('marked seen '+n);
  // open batch trial list and find PN1
  await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200); await T.toBatch(page); const c=await T.card(page); log('batch card has PN1: '+/q59 PN1 · /.test(c)+' status line: '+(c.split('\n').filter(l=>l.startsWith('q59 PN1 · ')).join('/'))); await page.getByText('Trial requests',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'trial-requests-X-002-V2','01-moved-request-in-batch');
}
