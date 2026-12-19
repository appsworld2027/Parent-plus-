// In-page REST/RPC call with the page's own session token (never printed). Session is chunked in sessionStorage (src/auth/storage.ts).
export async function api(page,method,path,body,{noauth=false}={}){
  return page.evaluate(async([m,p,b,na])=>{
    let tok=null; try{ const key='sb-zcgcnycnanqkbdlwojln-auth-token'; const man=JSON.parse(sessionStorage.getItem(key)); let s=''; for(let i=0;i<man.count;i++) s+=sessionStorage.getItem(`${key}.${man.generation}.${i}`); tok=JSON.parse(decodeURIComponent(s)).access_token; }catch{}
    const h={apikey:'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5','content-type':'application/json'}; if(tok&&!na) h.authorization='Bearer '+tok;
    const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co'+p,{method:m,headers:h,body:b?JSON.stringify(b):undefined}); const t=await r.text(); return {status:r.status,body:t.slice(0,700),hasTok:!!tok};
  },[method,path,body||null,noauth]);
}
