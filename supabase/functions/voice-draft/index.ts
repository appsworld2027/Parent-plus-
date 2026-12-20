// Wires Supabase REST calls to the handler deps. Table/RPC shapes follow candidate
// 202612040010_voice_notes.sql (columns created_by, storage_path, mime; RPCs reserve_voice_note,
// voice_note_roster, save_voice_draft, all service_role only). Apply that candidate before deploying.
import {createVoiceHandler,type VoiceDeps,type VoiceNote} from './handler.ts';
import {selectTranscriber} from './transcriber.ts';
import {draftRows} from './draftRows.ts';
import {storageObjectGone} from '../voice-retention/handler.ts';
const url=Deno.env.get('SUPABASE_URL')??'',pub=Deno.env.get('SUPABASE_ANON_KEY')??'',svc=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')??'';
const service={apikey:svc,Authorization:`Bearer ${svc}`,'Content-Type':'application/json'};
const t=()=>AbortSignal.timeout(10000);
const deps:VoiceDeps={
  transcriber:selectTranscriber({VOICE_FAKE_TRANSCRIBER:Deno.env.get('VOICE_FAKE_TRANSCRIBER')??'',VOICE_PAID_ENABLED:Deno.env.get('VOICE_PAID_ENABLED')??'',GROQ_API_KEY:Deno.env.get('GROQ_API_KEY')??'',DEEPGRAM_API_KEY:Deno.env.get('DEEPGRAM_API_KEY')??''}),
  async verifyUser(token){const r=await fetch(`${url}/auth/v1/user`,{headers:{apikey:pub,Authorization:`Bearer ${token}`},signal:t()});return r.ok?await r.json():null;},
  async getNote(id,token){
    const r=await fetch(`${url}/rest/v1/voice_notes?select=id,academy_id,created_by,batch_id,storage_path,mime&id=eq.${id}`,{headers:{apikey:pub,Authorization:`Bearer ${token}`},signal:t()});
    if(!r.ok)return null;const [n]=await r.json();
    return n?{id:n.id,academyId:n.academy_id,ownerId:n.created_by,batchId:n.batch_id,sessionDate:null,audioPath:n.storage_path,mime:n.mime}:null;
  },
  async reserveQuota(academy){
    const r=await fetch(`${url}/rest/v1/rpc/reserve_voice_note`,{method:'POST',headers:service,body:JSON.stringify({target_academy:academy}),signal:t()});
    if(r.ok)return 'ok';const e=await r.json();return e.code==='P0002'?'limit_month':'limit';
  },
  async loadAudio(path,max){
    const r=await fetch(`${url}/storage/v1/object/voice-notes/${path}`,{headers:service,signal:AbortSignal.timeout(30000)});
    if(!r.ok||!r.body)return null;const reader=r.body.getReader();const chunks:Uint8Array[]=[];let size=0;
    for(;;){const p=await reader.read();if(p.done)break;size+=p.value.length;if(size>max){await reader.cancel();return 'too_large';}chunks.push(p.value);}
    const out=new Uint8Array(size);let o=0;for(const c of chunks){out.set(c,o);o+=c.length;}return out;
  },
  async loadRoster(note:VoiceNote){
    const r=await fetch(`${url}/rest/v1/rpc/voice_note_roster`,{method:'POST',headers:service,body:JSON.stringify({target_note:note.id}),signal:t()});
    return r.ok?await r.json():[];
  },
  async saveDraft({note,transcript,language,items,unassigned,unassignedFlag,batch}){
    // Batch note, flagged loose text and each unassigned sentence (QA-DEF-1904) travel inside draft_items so save_voice_draft keeps its signature (candidate 202612050030).
    const {rows,unassignedText}=draftRows({items,unassigned,unassignedFlag,batch});
    const r=await fetch(`${url}/rest/v1/rpc/save_voice_draft`,{method:'POST',headers:service,body:JSON.stringify({target_note:note.id,transcript_text:transcript,detected_language:language,draft_items:rows,unassigned_text:unassignedText}),signal:t()});
    if(!r.ok)throw new Error('save');return {draftId:await r.json()};
  },
  // QA-DEF-2702: no Content-Type on a bodiless DELETE (Storage rejects it with 400), treat 400 not_found as gone, and clear any stale queue row.
  async deleteAudio(path){
    const r=await fetch(`${url}/storage/v1/object/voice-notes/${path.split('/').map(encodeURIComponent).join('/')}`,{method:'DELETE',headers:{apikey:svc,Authorization:`Bearer ${svc}`},signal:t()});
    const body=r.ok?'':await r.text().catch(()=>'');
    if(!storageObjectGone(r.status,body))throw new Error('delete');
    await fetch(`${url}/rest/v1/rpc/voice_clear_deletion`,{method:'POST',headers:service,body:JSON.stringify({target_path:path}),signal:t()}).catch(()=>{});
  },
  async queueDeletion(path){const r=await fetch(`${url}/rest/v1/rpc/queue_voice_audio_deletion`,{method:'POST',headers:service,body:JSON.stringify({target_path:path}),signal:t()});if(!r.ok)throw new Error('queue');},
};
Deno.serve(createVoiceHandler(deps));
