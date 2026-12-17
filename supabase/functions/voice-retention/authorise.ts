// QA-DEF-6324: who may start the retention sweep (it runs with the service role). Deno-free so a test drives the real rule.
// Allowed: the service-role key as bearer, or header x-retention-secret equal to public.push_settings 'retention_cron_secret' (read with the service key).
// Everything else (anon, parent, coach tokens, no credentials, an empty key or secret, a failed or empty settings read) is refused: fail closed.
import {sameSecret} from './handler.ts';
export function createAuthorised(o:{url:string;serviceKey:string;fetchFn:typeof fetch;timeoutMs?:number}):(req:Request)=>Promise<boolean>{
  const {url,serviceKey,fetchFn}=o;
  return async(req)=>{
    const bearer=(req.headers.get('authorization')??'').replace(/^Bearer\s+/i,'');
    if(sameSecret(bearer,serviceKey))return true;
    const sent=req.headers.get('x-retention-secret')??'';if(!sent||!serviceKey)return false;
    const r=await fetchFn(`${url}/rest/v1/push_settings?name=eq.retention_cron_secret&select=value`,{headers:{apikey:serviceKey,Authorization:`Bearer ${serviceKey}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(o.timeoutMs??15000)});
    if(!r.ok)return false;
    const rows=await r.json() as {value?:string}[];
    return Array.isArray(rows)&&sameSecret(sent,rows[0]?.value??'');
  };
}
