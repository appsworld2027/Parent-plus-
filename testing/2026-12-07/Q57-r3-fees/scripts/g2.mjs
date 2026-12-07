export default async function({page,ctx,L,log}){
  const go=async()=>{ await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(2500); await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1500); await page.getByText('Reports',{exact:true}).first().click(); await page.waitForTimeout(6000); };
  const rt=async()=>{ const t=await L.text(page,4000); const i=t.indexOf('Attendance report'); return t.slice(i,i+330).replace(/\n/g,' | '); };
  await go(); log('DEC: '+await rt()); log('btns '+JSON.stringify((await L.buttons(page)).filter(x=>/month|next|prev/i.test(x))));
  await page.getByRole('button',{name:/Previous/}).first().click(); await page.waitForTimeout(4000); log('NOV (class 20 Nov, no marks): '+await rt()); await L.shot(page,'academy-reports-SC-003','01-month-with-class-no-marks');
  await page.getByRole('button',{name:/Previous/}).first().click(); await page.waitForTimeout(4000); log('OCT (empty): '+await rt()); await L.shot(page,'academy-reports-SC-003','02-empty-month');
  await page.getByRole('button',{name:/Next/}).first().click(); await page.getByRole('button',{name:/Next/}).first().click(); await page.waitForTimeout(3000); log('BACK DEC: '+await rt()+' next-count='+await page.getByRole('button',{name:/Next/}).count()); await L.shot(page,'academy-reports-SC-005','01-dec-held-1-cancelled-4');
  await page.route('**/rest/v1/class_sessions*',r=>r.abort()); await page.getByRole('button',{name:/Previous/}).first().click(); await page.waitForTimeout(6000); log('FAIL: '+await rt()); await L.shot(page,'academy-reports-SC-004','01-load-failure');
  await page.unroute('**/rest/v1/class_sessions*'); await page.getByRole('button',{name:'Try again'}).first().click().catch(()=>log('no try again')); await page.waitForTimeout(5000); log('RETRY: '+await rt()); await L.shot(page,'academy-reports-SC-004','02-after-try-again');
}
