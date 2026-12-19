export default async function({page,L,log}){
  // 2004: click Fee plan as early as possible, sample text every 150 ms
  await page.getByRole('tab',{name:'Fees',exact:true}).click();
  await page.getByRole('button',{name:'Fee plan',exact:true}).click({timeout:20000});
  const seen=new Set(); let shotTaken=false;
  for(let i=0;i<50;i++){ const t=await L.text(page,3000); for(const m of t.match(/Add a batch before setting a fee plan\.|Loading your batches…|Clay Juniors/g)||[]) seen.add(m+'@'+(i*0.15).toFixed(1)+'s'); if(i===1) await L.shot(page,'QA-DEF-2004','01-early'); await page.waitForTimeout(150); }
  await L.shot(page,'QA-DEF-2004','02-settled'); log('2004 timeline: '+[...seen].join(' | '));
  await page.getByRole('button',{name:'Back to fees',exact:true}).first().click().catch(()=>{}); await page.waitForTimeout(1500);
  // 2211
  await page.getByRole('button',{name:'Record fee for Aarav Test'}).click(); await page.waitForTimeout(2000);
  const rg=await page.evaluate(()=>[...document.querySelectorAll('[role=radiogroup]')].map(g=>({labelledby:g.getAttribute('aria-labelledby'),radios:[...g.querySelectorAll('[role=radio]')].map(r=>r.innerText.trim()+':'+r.getAttribute('aria-checked'))})));
  log('2211 radiogroups: '+JSON.stringify(rg)); await L.shot(page,'QA-DEF-2211','01-method');
  await page.getByRole('radio',{name:'UPI'}).click(); await page.waitForTimeout(500);
  log('2211 after UPI click: '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('[role=radio]')].map(r=>r.innerText.trim()+':'+r.getAttribute('aria-checked')))));
  // 2210
  await page.getByLabel('Amount received (₹)').fill('2500');
  await page.getByRole('button',{name:/Review fee received/}).click(); await page.waitForTimeout(1500);
  await L.shot(page,'QA-DEF-2210','01-confirm-dialog');
  const act=()=>page.evaluate(()=>{const a=document.activeElement; return a?a.tagName+' role='+a.getAttribute('role')+' text='+(a.innerText||'').slice(0,40)+' body='+(a===document.body):'none';});
  log('2210 before confirm active: '+await act());
  await page.getByRole('button',{name:/Confirm fee save/}).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(3500);
  log('2210 after confirm active: '+await act()); await L.shot(page,'QA-DEF-2210','02-after-confirm');
  await page.keyboard.press('Tab'); log('2210 after one Tab: '+await act());
  log(await L.text(page,900));
}
