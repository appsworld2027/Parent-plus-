export default async function({page,L,log}){
  const prop=async()=>{ const x=await L.text(page,3500); const i=x.indexOf('Fee plan helper'); const seg=x.slice(i,x.indexOf('Back to fees',i)); const m=seg.match(/(First child|Second child[^\n]*|Enter [^\n]*|[^\n]*(?:must|Use|rejected|between)[^\n]*)/g); return (m||[]).join(' || ')+' ## '+(seg.match(/[^\n]*₹[^\n]*/g)||[]).join(' / '); };
  await L.openFees(page); await page.getByRole('button',{name:'Fee plan',exact:true}).click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Term',exact:true}).click(); await page.waitForTimeout(500);
  const term=async(a,m,w,disc)=>{ await page.getByLabel('Rupees for the whole term').fill(String(a)); await page.getByLabel('Months in the term').fill(String(m)); await page.getByLabel('Which month of the term (1 = first)').fill(String(w)); await page.getByLabel(/Sibling discount/).fill(String(disc)); await page.waitForTimeout(400); return prop(); };
  for(const w of [1,2,3]){ log(`FP-03 term 1000/3 month ${w}: `+await term(1000,3,w,0)); await L.shot(page,'coach-plus-week-fees-unwell-FP-03','0'+(w+1)+'-month-'+w); }
  log('FP-03 4500/3 month1: '+await term(4500,3,1,0));
  log('FP-04 term 1000/3 m1 discount 10: '+await term(1000,3,1,10)); await L.shot(page,'coach-plus-week-fees-unwell-X-053','02-term-discount10');
  await page.getByRole('button',{name:'Monthly',exact:true}).click(); await page.waitForTimeout(400);
  const mo=async(a,d)=>{ await page.getByLabel('Rupees per month').fill(String(a)); await page.getByLabel(/Sibling discount/).fill(String(d)); await page.waitForTimeout(400); return prop(); };
  log('FP-04 monthly 1500 disc10: '+await mo(1500,10)); await L.shot(page,'coach-plus-week-fees-unwell-FP-04','01-discount-10');
  let n=0; for(const a of ['-5','0','abc','1e3','1000001','12.345','1000000']){ n++; log(`FP-05 amount ${a}: `+await mo(a,0)); if(['-5','abc','1000001'].includes(a)) await L.shot(page,'coach-plus-week-fees-unwell-FP-05','0'+n+'-amount-'+a.replace(/\W/g,'')); }
  for(const d of ['-1','51','10.5','NaN','50']){ n++; log(`FP-05 discount ${d}: `+await mo(1500,d)); if(['-1','51','NaN'].includes(d)) await L.shot(page,'coach-plus-week-fees-unwell-FP-05','0'+n+'-disc-'+d.replace(/\W/g,'')); }
  // FP-06: propose then leave
  await mo(1500,10); await page.getByRole('button',{name:'Back to fees',exact:true}).first().click(); await page.waitForTimeout(2500); log('FP-06 after leave: '+(await L.text(page,900)).replace(/\n/g,' | ').slice(0,500)); await L.shot(page,'coach-plus-week-fees-unwell-FP-06','01-after-leave');
}
