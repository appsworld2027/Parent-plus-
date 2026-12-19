export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Support and safety');
  const reqs=[]; page.on('request',r=>{ if(/close_support_case/.test(r.url())) reqs.push(1); });
  await page.getByRole('button',{name:'Close Fictional fee question Q52 as Resolved',exact:true}).dblclick(); await page.waitForTimeout(3000); let t=await L.text(page,20000); out('sc-close',sw(t.slice(t.search(/Private to you/),t.search(/Private to you/)+360))+' closeReqs='+reqs.length); await L.cshot(page,'sc-closed');
  const pd=page.getByLabel('Problem description',{exact:true}); const prep=page.getByRole('button',{name:'Prepare report',exact:true});
  const rep=async(v)=>{ await pd.fill(v); await prep.click(); await page.waitForTimeout(1500); const t=await L.text(page,20000); const i=t.search(/Report a problem/); return sw(t.slice(i,i+520)); };
  out('rp-email',await rep('It broke for parent test@example.test today')); await L.cshot(page,'rp-email');
  out('rp-phone',await rep('Call me on 9000052099 about it'));
  out('rp-token',await rep('key sb_probe_abcdefghijklmnopqrstuvwx1234 was shown'));
  out('rp-jwt',await rep('token e'+'yJhbGciOiJIUzI1NiJ9.e'+'yJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnop failed'));
  out('rp-clean',await rep('The attendance screen showed a spinner for a long time')); await L.cshot(page,'rp-clean');
  out('rp-share-btn',(await page.getByRole('button',{name:'Share problem report'}).count()));
  await page.getByRole('button',{name:'Share problem report'}).first().click().catch(()=>{}); await page.waitForTimeout(2000); t=await L.text(page,20000); out('rp-share-result',sw(t.slice(t.search(/Report a problem/),t.search(/Report a problem/)+700))); await L.cshot(page,'rp-share');
  // diagnostics
  const b=await L.btns(page); out('diag-btns',b.filter(x=>/diagnostic|safe error|Prepare|Clear/i.test(x)).join(' / '));
  const run=page.getByRole('button',{name:'Run safe error check',exact:true}); if(await run.count()){ await run.scrollIntoViewIfNeeded(); await run.click(); await page.waitForTimeout(1500); }
  const prepd=page.getByRole('button',{name:'Prepare diagnostic report',exact:true}); if(await prepd.count()){ await prepd.click(); await page.waitForTimeout(2000); }
  t=await L.text(page,30000); const k=t.search(/Sanitized report/); out('diag-report',k>=0?sw(t.slice(k,k+900)):'none; '+sw(t.slice(0,200))); await L.cshot(page,'diag-report');
  out('diag-conn',sw(t.slice(t.search(/Connection status/),t.search(/Connection status/)+420)));
  out('diag-pii',/Asha|Q52 Clay|Ria Test|@example|eyJ|password/i.test(t.slice(Math.max(0,k))));
}
