export default async function({page,L,log}){
  const T=async(re)=>{ const t=await L.text(page,6000); return t.split('\n').filter(l=>re.test(l)).join(' | '); };
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Open invoice for Ria Sen'}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Reverse',exact:true}).first().click(); await page.waitForTimeout(1500);
  log('REV FORM: '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).trim().slice(0,50)))));
  const r=page.getByLabel(/Reason/i).last(); await r.fill('Entered by mistake (QA retest)');
  const reqs=[]; page.on('request',q=>{ if(/reverse/i.test(q.url())&&q.method()==='POST') reqs.push(q.url().split('/').pop()); });
  const rb=page.getByRole('button',{name:/Reverse|Confirm/i}); log('btns '+await rb.count());
  await page.getByRole('button',{name:'Review correction'}).click(); await page.waitForTimeout(1200);
  await page.getByRole('button',{name:'Confirm fee save'}).dblclick();
  await page.waitForTimeout(5000);
  log('reverse rpc calls: '+JSON.stringify(reqs));
  log('AFTER REVERSE: '+await T(/Recorded|Reversed|Balance|Receipts/));
  log('SHOT '+await L.shot(page,'QA-DEF-2003','receipt-reversed'));
}
