// voice-retention: the scheduled sweep that makes the 24-hour audio promise true. It (1) runs purge_expired_voice_data (expired audio rows,
// unapproved drafts after 7 days), then (2) removes every blob queued in coach_private.voice_object_deletions through the Storage API and
// clears a queue row only after its blob is really gone. A blob that cannot be removed stays queued and is retried next sweep.
// The response carries counts only: never a path, name or text. Same shape as voice-draft/handler.ts.
export interface RetentionDeps{
  purge():Promise<number>;
  pending(max:number):Promise<string[]>;
  deleteBlob(path:string):Promise<boolean>;
  clear(path:string):Promise<void>;
  // QA-DEF-6324: true only for the cron secret header or the service-role key. Anon, parent and coach tokens never pass.
  authorised(request:Request):Promise<boolean>|boolean;
}
// Constant-shape compare; an empty value never matches (an unset secret must not open the function).
export function sameSecret(a:string,b:string):boolean{if(!a||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
export const SWEEP_BATCH=200;
// QA-DEF-2702: a Storage DELETE must not say Content-Type: application/json without a body (Storage answers 400
// FST_ERR_CTP_EMPTY_JSON_BODY and the blob stays). Each path segment is URL-encoded. voice-draft/index.ts uses the same shape.
export function storageDeleteRequest(base:string,key:string,path:string):[string,RequestInit]{
  const object=path.split('/').map(encodeURIComponent).join('/');
  return [`${base}/storage/v1/object/voice-notes/${object}`,{method:'DELETE',headers:{apikey:key,Authorization:`Bearer ${key}`}}];
}
// A DELETE of an object that was never uploaded (a failed upload, or a typed draft with no audio) gets HTTP 400 with
// statusCode "404" / error "not_found" from Storage, not a 404. That object is already gone, so its queue row is cleared.
export function storageObjectGone(status:number,body:string):boolean{
  if((status>=200&&status<300)||status===404)return true;
  if(status!==400)return false;
  try{const e=JSON.parse(body) as {statusCode?:unknown;error?:unknown};return String(e.statusCode)==='404'||e.error==='not_found';}catch{return false;}
}
// The Storage wiring the sweep uses (index.ts). Kept here, Deno-free, so a test drives the real status handling (P118, 2702).
export function storageDeleteBlob(base:string,key:string,fetchFn:typeof fetch,timeoutMs=15000):(path:string)=>Promise<boolean>{
  return async(path)=>{const [to,init]=storageDeleteRequest(base,key,path);const r=await fetchFn(to,{...init,signal:AbortSignal.timeout(timeoutMs)});return storageObjectGone(r.status,r.ok?'':await r.text().catch(()=>''));};
}
export function createRetentionHandler(deps:RetentionDeps){
  return async(request:Request):Promise<Response>=>{
    const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info,x-retention-secret','Access-Control-Allow-Methods':'POST, OPTIONS'}});
    if(request.method==='OPTIONS')return reply(200,{});
    if(request.method!=='POST')return reply(405,{code:'METHOD'});
    let ok=false;try{ok=await deps.authorised(request);}catch{ok=false;}
    if(!ok)return reply(401,{code:'NOT_ALLOWED'});
    let purged=0,purgeFailed=false;
    try{purged=await deps.purge();}catch{purgeFailed=true;}
    let deleted=0,failed=0;
    try{
      for(const path of await deps.pending(SWEEP_BATCH)){
        let gone=false;try{gone=await deps.deleteBlob(path);}catch{gone=false;}
        if(!gone){failed+=1;continue;}
        try{await deps.clear(path);deleted+=1;}catch{failed+=1;}
      }
    }catch{return reply(500,{code:'UNAVAILABLE'});}
    if(purgeFailed)return reply(500,{code:'PURGE',deleted,failed});
    return reply(200,{purged,deleted,failed});
  };
}
