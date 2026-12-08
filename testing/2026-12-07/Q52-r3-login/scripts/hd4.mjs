export default async function({page,L,log}){
  const out=(k,v)=>log(`${k}: ${v}`); const h=L.hdrs(page); await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(1500);
  const g=await page.evaluate(async({a,k})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/academy_holidays?select=id,name&limit=3',{headers:{apikey:k,authorization:a}}); return r.status+' '+await r.text(); },{a:h.a,k:h.k}); out('list',g.slice(0,200));
  const id=JSON.parse(g.slice(4))[0]?.id; if(!id){ out('noid',''); return; }
  for(const i of [1,2]){ out('remove-'+i,await page.evaluate(async({a,k,id})=>{ const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/remove_academy_holiday',{method:'POST',headers:{apikey:k,authorization:a,'content-type':'application/json'},body:JSON.stringify({target_holiday:id})}); return r.status+' '+(await r.text()).slice(0,140); },{a:h.a,k:h.k,id})); }
}
