export default async function({page,L,log}){
  const T=async(re)=>{ const t=await L.text(page,6000); return t.split('\n').filter(l=>re.test(l)).join(' | '); };
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Open invoice for Ria Sen'}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'Record manual payment'}).click(); await page.waitForTimeout(1200);
  await page.getByLabel('Amount received (₹)').fill('500');
  await page.getByRole('button',{name:'Review manual payment'}).click(); await page.waitForTimeout(1500);
  log('REVIEW: '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).trim().slice(0,50)))));
  const reqs=[]; page.on('request',r=>{ if(/record_manual_payment|rpc\/.*payment/i.test(r.url())&&r.method()==='POST') reqs.push(r.url().split('/').pop()); });
  const c=page.getByRole('button',{name:/Confirm/i}).first(); if(await c.count()) { await c.dblclick(); } 
  await page.waitForTimeout(5000);
  log('payment rpc calls after dblclick: '+JSON.stringify(reqs));
  log('AFTER RECORD: '+await T(/Recorded|Balance|Receipts|₹|Reversed|Reverse/));
  log('SHOT '+await L.shot(page,'QA-DEF-2003','receipt-recorded'));
  log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,button')].filter(e=>e.offsetParent).map(e=>(e.getAttribute('aria-label')||e.placeholder||e.innerText).trim().slice(0,50)))));
}
