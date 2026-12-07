export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1200);
  let t=await L.text(page,30000); out('root-has-diag',/Connection status|Run safe error check/.test(t)); const hasBtn=await page.getByRole('button',{name:'Run safe error check',exact:true}).count(); out('btn-run',hasBtn);
  if(!hasBtn){ // try Settings-like roots: scroll
    await page.mouse.wheel(0,3000); await page.waitForTimeout(500); out('btns',(await L.btns(page)).join(' / ').slice(0,300)); }
  // scrubbed preview in support
  await L.menu(page,'Support and safety'); const pd=page.getByLabel('Problem description',{exact:true}); await pd.fill('It broke for parent test@example.test call 9000052099 key sb_probe_abcdefghijklmnopqrstuvwx1234'); await page.getByRole('button',{name:'Prepare report',exact:true}).click(); await page.waitForTimeout(1500);
  out('scrub-field-value',(await pd.inputValue()).slice(0,200)); out('inputs',(await page.locator('textarea,input').evaluateAll(es=>es.map(e=>(e.getAttribute('aria-label')||'')+'='+(e.value||'').slice(0,120)))).join(' | ')); await L.cshot(page,'rp-scrubbed');
}
