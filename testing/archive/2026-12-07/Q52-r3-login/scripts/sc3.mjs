export default async function({page,L,log}){
  const out=(k,v)=>log(`${k}: ${v}`); const h=L.hdrs(page); await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await page.waitForTimeout(1500);
  const r=await page.evaluate(async({a,k})=>{ const H={apikey:k,authorization:a,'content-type':'application/json'}; const aid='507f8f90-697f-49c9-8b68-847534f21518'; let ok=0,first=''; for(let i=0;i<104;i++){ const x=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/rpc/open_support_case',{method:'POST',headers:H,body:JSON.stringify({target_academy:aid,category_in:'other',urgency_in:'normal',summary_in:'Fictional cap probe '+i+' Q52'})}); if(x.status===200) ok++; else { first=i+': '+x.status+' '+(await x.text()).slice(0,120); break; } } 
   const ids=await (await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/support_cases?select=id&status=eq.open&limit=1',{headers:H})).json().catch(()=>[]);
   return {ok,first,ids}; },{a:h.a,k:h.k}); out('cap-probe',JSON.stringify(r).slice(0,300));
}
