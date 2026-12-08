export default async function({page,L,log,q}){
  const id='FIX-407'; { const b=page.getByRole('button',{name:'Back to fees',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(2000); await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByLabel('UPI id',{exact:true}).fill('q65studio@okbank'); await page.getByLabel('Name families see',{exact:true}).fill('Fictional R3 Q65 Studio');
  const h=route=>{ if(route.request().method()==='OPTIONS') return route.continue(); return route.abort('connectionreset'); };
  await page.route(/supabase\.co\/rest\/v1\/(rpc\/[a-z_]*(payment|upi)[a-z_]*|academy_payment[a-z_]*|[a-z_]*payment_settings[a-z_]*)/,h);
  await page.route(/supabase\.co\/rest\/v1\//,h,{times:0}).catch(()=>{});
  await page.getByRole('button',{name:'Save payment details',exact:true}).click(); await page.waitForTimeout(5000);
  log('ABORT: '+(await L.text(page,3000)).split('\n').filter(l=>/reach|server|Check the details|Not saved|Saved|Nothing was saved/i.test(l)).join(' | ')); await page.getByText(/Could not reach|Not saved/).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,'upi-abort');
  await page.unrouteAll({behavior:'ignoreErrors'});
  await page.getByRole('button',{name:'Save payment details',exact:true}).click(); await page.waitForTimeout(5000);
  log('NORMAL retry: '+(await L.text(page,3000)).split('\n').filter(l=>/reach|server|Check the details|Not saved|Saved|Nothing was saved/i.test(l)).join(' | ')); await page.getByText(/Saved\./).first().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,'upi-after-recovery');
}
