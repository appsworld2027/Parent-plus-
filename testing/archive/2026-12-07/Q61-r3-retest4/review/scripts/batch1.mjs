export default async function({page,L,log,q}){
  const id='trial-requests-X-001'; const errs=[]; page.on('console',m=>{ if(m.type()==='error') errs.push(m.text().slice(0,160)); }); page.on('pageerror',e=>errs.push('pageerror '+String(e).slice(0,160)));
  { const b=page.getByRole('button',{name:'Back to classes',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1000);} }
  await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(800);
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000); await page.getByText('Batches',{exact:true}).first().click(); await page.waitForTimeout(3500);
  log('BATCHES: '+(await L.text(page,2500)).split('\n').slice(0,25).join(' | ')); log(JSON.stringify((await L.buttons(page)).slice(0,30)));
  await page.getByRole('button',{name:'Batches',exact:true}).click(); await page.waitForTimeout(3000); log('BATCH LIST: '+JSON.stringify((await L.buttons(page)).filter(b=>/Clay|Bronze|batch|Batch/.test(b))));
  const op=page.getByRole('button',{name:/Clay Juniors/}).first(); await op.click(); await page.waitForTimeout(4000);
  const t=await L.text(page,6000); log('BATCH OPEN: has Trial requests card='+/Trial requests/.test(t)+' ; '+t.split('\n').filter(l=>/Trial|trial|request/i.test(l)).slice(0,8).join(' | ')); await page.getByText(/Trial requests/).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,'01-batch-open-trial-requests'); log('console errors: '+JSON.stringify(errs));
}
