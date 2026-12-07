// Wires Supabase REST calls to the retention handler. Needs candidate 202612050040_voice_retention.sql (service_role RPCs
// voice_pending_deletions, voice_clear_deletion) and 202612040010_voice_notes.sql (purge_expired_voice_data). Scheduled by pg_cron
// (candidate 202612050041_voice_retention_schedule.sql). Runs with the service role inside the function; the caller only needs a valid key.
import {createRetentionHandler,storageDeleteRequest,storageObjectGone,type RetentionDeps} from './handler.ts';
const url=Deno.env.get('SUPABASE_URL')??'',svc=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')??'';
const service={apikey:svc,Authorization:`Bearer ${svc}`,'Content-Type':'application/json'};
const t=()=>AbortSignal.timeout(15000);
const rpc=(name:string,body:unknown)=>fetch(`${url}/rest/v1/rpc/${name}`,{method:'POST',headers:service,body:JSON.stringify(body),signal:t()});
const deps:RetentionDeps={
  async purge(){const r=await rpc('purge_expired_voice_data',{});if(!r.ok)throw new Error('purge');return Number(await r.json())||0;},
  async pending(max){const r=await rpc('voice_pending_deletions',{max_rows:max});if(!r.ok)throw new Error('pending');return (await r.json() as string[]).filter(p=>typeof p==='string');},
  async deleteBlob(path){const [to,init]=storageDeleteRequest(url,svc,path);const r=await fetch(to,{...init,signal:t()});return storageObjectGone(r.status,r.ok?'':await r.text().catch(()=>''));},
  async clear(path){const r=await rpc('voice_clear_deletion',{target_path:path});if(!r.ok)throw new Error('clear');},
};
Deno.serve(createRetentionHandler(deps));
