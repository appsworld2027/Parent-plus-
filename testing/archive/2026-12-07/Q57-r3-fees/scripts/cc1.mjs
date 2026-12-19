export default async function({browser,ctx,page,L,log,signIn}){
  const A=page; const cB=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Kolkata',locale:'en-IN'}); const B=await cB.newPage(); await signIn(B,'coach'); await B.waitForTimeout(3000);
  // Test 1: double tap confirm on Ria payment 100
  await L.openInv(A,'Ria Test'); await A.getByRole('button',{name:'Record manual payment',exact:true}).click(); await A.waitForTimeout(1000); await A.getByLabel('Amount received (₹)').fill('100'); await A.getByRole('button',{name:/Review manual/}).click(); await A.waitForTimeout(1200);
  const c=A.getByRole('button',{name:/Confirm fee save/}); await Promise.all([c.dblclick({delay:10,timeout:5000}).catch(()=>c.click()), A.waitForTimeout(100)]); await A.waitForTimeout(5000); log('T1 after double-tap: '+(await L.text(A,1500)).replace(/\n/g,' | ').slice(0,420)); await L.shot(A,'core-fees-X-023','01-double-tap-result');
  // Test 2: A pays Kiara 100 while B voids Kiara
  await L.openInv(A,'Kiara Test'); await L.openInv(B,'Kiara Test');
  await A.getByRole('button',{name:'Record manual payment',exact:true}).click(); await A.waitForTimeout(1000); await A.getByLabel('Amount received (₹)').fill('100'); await A.getByRole('button',{name:/Review manual/}).click(); await A.waitForTimeout(1000);
  await B.getByLabel('Reason (required)').fill('Concurrent void test'); await B.getByRole('button',{name:'Void invoice',exact:true}).click(); await B.waitForTimeout(1000);
  await Promise.all([A.getByRole('button',{name:/Confirm fee save/}).click(), B.getByRole('button',{name:/Confirm fee save/}).click()]); await A.waitForTimeout(6000); await B.waitForTimeout(2000);
  log('T2 A: '+(await L.text(A,1200)).replace(/\n/g,' | ').slice(0,380)); log('T2 B: '+(await L.text(B,1200)).replace(/\n/g,' | ').slice(0,380)); await L.shot(A,'core-fees-X-023','02-tabA-result'); await L.shot(B,'core-fees-X-023','03-tabB-result');
}
