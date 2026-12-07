// In-page REST/RPC call with the page's own session token (never printed).
export async function api(page,method,path,body,{noauth=false,tokenFrom=null}={}){
  return page.evaluate(async([m,p,b,na])=>{
    let tok=null; for(const k of Object.keys(sessionStorage)){ try{ const o=JSON.parse(sessionStorage.getItem(k)); if(o&&o.access_token){ tok=o.access_token; break; } if(o&&o.currentSession&&o.currentSession.access_token){ tok=o.currentSession.access_token; break; } }catch{} }
    const h={apikey:'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5','content-type':'application/json'}; if(tok&&!na) h.authorization='Bearer '+tok;
    const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co'+p,{method:m,headers:h,body:b?JSON.stringify(b):undefined}); const t=await r.text(); return {status:r.status,body:t.slice(0,600),hasTok:!!tok};
  },[method,path,body||null,noauth]);
}
