export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`); const oh=L.hdrs(page);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Settings and account');
  const d=page.getByLabel('Holiday date',{exact:true}), n=page.getByLabel('Holiday name',{exact:true}), add=page.getByRole('button',{name:'Add holiday',exact:true});
  const sec=async()=>{ const t=await L.text(page,20000); const ls=t.split('\n'); const i=ls.findIndex(l=>/Nothing is cancelled for you/.test(l)); const rest=ls.slice(i+1).filter(l=>!/^(20\d\d-|Remove )/.test(l)&&!/^(Thoughtful|⌂|Today|Schedule|Post|Students|Fees|▦|\+|☺|₹)/.test(l)); return rest.slice(0,3).join(' | ').slice(0,200)+' || listed='+ls.filter(l=>/^20\d\d-\d\d-\d\d · /.test(l)).length; };
  const go=async(dt,nm,w=2500)=>{ await d.fill(dt); await n.fill(nm); await add.click(); await page.waitForTimeout(w); return sec(); };
  out('hd-add-2',await go('2027-02-25','Fictional Holi Q52')); out('hd-add-1',await go('2027-02-10','Fictional Early break Q52')); await L.cshot(page,'hd-order');
  out('hd-impossible',await go('2026-02-30','Bad date')); await L.cshot(page,'hd-impossible');
  out('hd-blank-name',await go('2027-02-12','')); out('hd-61',await go('2027-02-12','N'.repeat(61))); await L.cshot(page,'hd-61'); out('hd-60',await go('2027-02-12','N'.repeat(60)));
  out('hd-duplicate',await go('2027-02-12','Duplicate day')); await L.cshot(page,'hd-dup');
  out('hd-xss',await go('2027-02-13','<script>alert(1)</script>')); out('hd-long-5000',await go('2027-02-14','z'.repeat(5000)));
  // double tap
  await d.fill('2027-02-15'); await n.fill('Double tap day'); const reqs=[]; page.on('request',r=>{ if(/add_academy_holiday/.test(r.url())) reqs.push(1); }); await add.dblclick(); await page.waitForTimeout(3000); out('hd-dbl-requests',reqs.length); 
  // 101st via RPC: need academy id; list count
  const ids=JSON.parse((await import('node:fs')).readFileSync(L.CRED+'ids.json','utf8'));
  let ok=0,first=''; for(let i=0;i<101;i++){ const dt=new Date(Date.UTC(2027,4,1)+i*864e5).toISOString().slice(0,10); const r=await L.rpc(page,oh,'add_academy_holiday',{target_academy:ids.aid,on_in:dt,name_in:'Q52 limit '+i}); if(/^2/.test(r)) ok++; else { first=i+': '+r.slice(0,140); break; } }
  out('hd-cap-ok-count',ok+' firstRefusal='+first);
  // remove via UI: first remove button
  const rm=page.getByRole('button',{name:/^Remove holiday/}); out('hd-remove-btns',await rm.count()); 
  // load failure: block rest holiday table
  await page.route(/academy_holidays/,r=>r.abort('internetdisconnected')); await page.reload({waitUntil:'networkidle'}); await L.waitToday(page).catch(()=>{}); await L.menu(page,'Settings and account'); out('hd-load-fail',await sec()); await L.cshot(page,'hd-loadfail'); out('hd-tryagain',await page.getByRole('button',{name:/Try again/}).count()); await page.unroute(/academy_holidays/);
}
