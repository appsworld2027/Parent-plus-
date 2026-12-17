// Wires Supabase REST calls to the retention handler. Needs candidate 202612050040_voice_retention.sql (service_role RPCs
// voice_pending_deletions, voice_clear_deletion) and 202612040010_voice_notes.sql (purge_expired_voice_data). Scheduled by pg_cron
// (candidate 202612050041_voice_retention_schedule.sql). Runs with the service role inside the function. QA-DEF-6324: the caller must send header x-retention-secret (stored in public.push_settings 'retention_cron_secret', candidate 202612170100) or the service-role key as bearer; anon, parent and coach tokens get 401.
import {createRetentionHandler,sameSecret,storageDeleteBlob,type RetentionDeps} from './handler.ts';
const url=Deno.env.get('SUPABASE_URL')??'',svc=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')??'';
const service={apikey:svc,Authorization:`Bearer ${svc}`,'Content-Type':'application/json'};
const t=()=>AbortSignal.timeout(15000);
const rpc=(name:string,body:unknown)=>fetch(`${url}/rest/v1/rpc/${name}`,{method:'POST',headers:service,body:JSON.stringify(body),signal:t()});
const admin=(path:string)=>fetch(`${url}/rest/v1/${path}`,{headers:service,signal:t()});
const deps:RetentionDeps={
  async authorised(req){
    const bearer=(req.headers.get('authorization')??'').replace(/^Bearer\s+/i,'');
    if(sameSecret(bearer,svc))return true;
    const sent=req.headers.get('x-retention-secret')??'';if(!sent)return false;
    const r=await admin("push_settings?name=eq.retention_cron_secret&select=value");if(!r.ok)return false; // fail closed
    const rows=await r.json() as {value?:string}[];return sameSecret(sent,rows[0]?.value??'');
  },
  async purge(){const r=await rpc('purge_expired_voice_data',{});if(!r.ok)throw new Error('purge');return Number(await r.json())||0;},
  async pending(max){const r=await rpc('voice_pending_deletions',{max_rows:max});if(!r.ok)throw new Error('pending');return (await r.json() as string[]).filter(p=>typeof p==='string');},
  deleteBlob:storageDeleteBlob(url,svc,fetch),
  async clear(path){const r=await rpc('voice_clear_deletion',{target_path:path});if(!r.ok)throw new Error('clear');},
};
Deno.serve(createRetentionHandler(deps));
