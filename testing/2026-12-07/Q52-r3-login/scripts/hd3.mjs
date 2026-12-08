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
  const rm=page.getByRole('button',{name:/^Remove /}); const nb=await rm.count(); out('hd-remove-btns',nb); await L.cshot(page,'hd-list');
  const firstLabel=await rm.first().getAttribute('aria-label'); await rm.first().click(); await page.waitForTimeout(2500); out('hd-remove-1',await sec()+' removed='+firstLabel); await L.cshot(page,'hd-removed');
  out('hd-remove-2-gone-ui',(await page.getByRole('button',{name:firstLabel,exact:true}).count())===0);
  const ids2=await page.evaluate(async({h})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/academy_holidays?select=id,on_date&limit=1&order=on_date',{headers:{apikey:h.k,Authorization:h.a}}); return r.status+' '+(await r.text()).slice(0,150); },oh); out('hd-rest-own-holidays',ids2);
  // load failure: block rest holiday table
  await page.route(/academy_holidays/,r=>r.abort('internetdisconnected')); await page.reload({waitUntil:'networkidle'}); await L.waitToday(page).catch(()=>{}); await L.menu(page,'Settings and account'); out('hd-load-fail',await sec()); await L.cshot(page,'hd-loadfail'); out('hd-tryagain',await page.getByRole('button',{name:/Try again/}).count()); await page.unroute(/academy_holidays/);
}
