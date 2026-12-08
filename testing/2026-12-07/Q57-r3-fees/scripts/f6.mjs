export default async function({ctx,page,L,log}){
  const seg=async(a,n=600)=>{ const t=await L.text(page,6000); const i=t.indexOf(a); return t.slice(i,i+n).replace(/\n/g,' | '); };
  await L.openFees(page); await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3500);
  const save=async(amt,start,tag)=>{ await page.getByLabel('New monthly fee in rupees').fill(amt); await page.getByLabel('Starts on (YYYY-MM-DD)').fill(start); await page.getByRole('button',{name:'Save new fee',exact:true}).click(); await page.waitForTimeout(3500); log(tag+': '+await seg('Fee plan versions',330)); };
  await save('1800','2027-02-01','SC-021 duplicate day (different amount)'); await L.shot(page,'coach-w3-money-SC-021','01-duplicate-day');
  await save('1800','2027-02-01','SC-021 same request twice (same amount)'); await L.shot(page,'coach-w3-money-SC-021','02-same-twice');
  // payment details
  const setUpi=async(v,n,tag)=>{ await page.getByLabel('UPI id').fill(v); await page.getByLabel('Name families see').fill(n); await page.getByRole('button',{name:'Save payment details',exact:true}).click(); await page.waitForTimeout(3000); log('UPI '+tag+': '+await seg('Payment details',420)); };
  await setUpi('qa57studio@okaxis','Fictional R3 Q57 Studio','valid'); await L.shot(page,'coach-w3-money-SC-002','01-valid-saved');
  for(const v of ['bad vpa','nohandle@','@x','a@b@c','x'.repeat(80)+'@ok']){ await setUpi(v,'Fictional R3 Q57 Studio','bad:'+v.slice(0,20)); }
  await L.shot(page,'coach-w3-money-SC-002','02-bad-vpa');
  await setUpi('qa57studio@okaxis','','empty payee'); await L.shot(page,'coach-w3-money-SC-002','03-empty-payee');
  await setUpi('qa57studio@okaxis','Fictional R3 Q57 Studio','restore');
  await L.openInv(page,'Ria Test'); log('INVOICE UPI: '+await seg('Pay by UPI',700)); log(JSON.stringify((await L.buttons(page)).filter(x=>/upi|pay|link|copy|share/i.test(x))));
  const hrefs=await page.evaluate(()=>[...document.querySelectorAll('a')].map(a=>a.href).filter(h=>/upi:/.test(h))); log('hrefs '+JSON.stringify(hrefs)); await L.shot(page,'coach-w3-money-SC-003','01-invoice-upi');
}
