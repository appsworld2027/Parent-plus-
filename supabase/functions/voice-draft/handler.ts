// voice-draft: transcribe a stored voice note and split it by child. Same shape as
// scan-roster/handler.ts. Transcript text appears only in the 200 body and saveDraft.
import {splitByChild,type RosterChild,type SplitItem} from './splitByChild.ts';
import type {Transcriber} from './transcriber.ts';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const maxAudio=10*1024*1024;
export const MAX_TYPED=5000;
export type VoiceNote={id:string;academyId:string;ownerId:string;batchId:string;sessionDate:string|null;audioPath:string;mime:string};
export interface VoiceDeps{
  transcriber:Transcriber|null;
  verifyUser(token:string):Promise<{id:string}|null>;
  getNote(noteId:string,token:string):Promise<VoiceNote|null>;
  reserveQuota(academyId:string):Promise<'ok'|'limit'|'limit_month'>;
  loadAudio(path:string,maxBytes:number):Promise<Uint8Array|'too_large'|null>;
  loadRoster(note:VoiceNote):Promise<RosterChild[]>;
  saveDraft(input:{note:VoiceNote;transcript:string;language:string;items:SplitItem[];unassigned:string;unassignedFlag?:string;batch:string;flags:string[]}):Promise<{draftId:string}>;
  deleteAudio(path:string):Promise<void>;
  // Records a blob whose delete failed so the retention sweep (voice-retention) retries it. Optional so older callers still work.
  queueDeletion?(path:string):Promise<void>;
  timeoutMs?:number;
}
export function createVoiceHandler(deps:VoiceDeps){
  return async(request:Request):Promise<Response>=>{
    const reply=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'}});
    if(request.method==='OPTIONS')return reply(200,{});
    if(request.method!=='POST')return reply(405,{code:'METHOD'});
    try{
      const match=/^Bearer (\S+)$/.exec(request.headers.get('Authorization')??'');if(!match)return reply(401,{code:'UNAUTHORIZED'});
      const user=await deps.verifyUser(match[1]);if(!user||!uuid.test(user.id))return reply(401,{code:'UNAUTHORIZED'});
      const body=await request.json().catch(()=>null) as {note?:unknown;text?:unknown}|null;
      // QA-DEF-1902: typed text ("Type instead") uses the same note, splitter and save, but no audio, transcriber or quota.
      const typed=!!body&&typeof body==='object'&&'text' in body; // a primitive JSON body is a 400 below, never a thrown 502
      if(!typed&&!deps.transcriber)return reply(503,{code:'SETUP'});
      if(!body||typeof body!=='object'||typeof body.note!=='string'||!uuid.test(body.note))return reply(400,{code:typed?'INVALID_TEXT':'INVALID_AUDIO'});
      const note=await deps.getNote(body.note,match[1]);
      if(!note||note.ownerId!==user.id)return reply(403,{code:'UNAUTHORIZED'});
      if(typed){
        const text=typeof body.text==='string'?body.text.trim():'';
        if(!text||text.length>MAX_TYPED)return reply(400,{code:'INVALID_TEXT'});
        const split=splitByChild(text,await deps.loadRoster(note));
        const saved=await deps.saveDraft({note,transcript:text,language:'',items:split.items,unassigned:split.unassigned,unassignedFlag:split.unassignedFlag,batch:split.batch,flags:split.flags});
        return reply(200,{draftId:saved.draftId,noteId:note.id,transcript:text,language:'',items:split.items,unassigned:split.unassigned,unassignedFlag:split.unassignedFlag,batch:split.batch,flags:split.flags});
      }
      if(!deps.transcriber)return reply(503,{code:'SETUP'});
      const quota=await deps.reserveQuota(note.academyId);
      if(quota!=='ok')return reply(429,{code:quota==='limit_month'?'LIMIT_MONTH':'LIMIT'});
      const audio=await deps.loadAudio(note.audioPath,maxAudio);
      if(audio==='too_large'||(audio&&audio.length>maxAudio))return reply(413,{code:'INVALID_AUDIO'});
      if(!audio||!audio.length||!note.mime.startsWith('audio/'))return reply(400,{code:'INVALID_AUDIO'});
      // Not AbortSignal.timeout: that one cannot be stopped and goes off long after the answer.
      const limit=new AbortController(),signal=limit.signal,timer=setTimeout(()=>limit.abort(new DOMException('timeout','TimeoutError')),deps.timeoutMs??40000);
      let result:{text:string;language:string};
      try{
        result=await Promise.race([deps.transcriber.transcribe(audio,note.mime,signal),new Promise<never>((_,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('timeout','TimeoutError'))))]);
      }catch(error){
        if(error instanceof DOMException&&(error.name==='TimeoutError'||error.name==='AbortError'))return reply(504,{code:'TIMEOUT'});
        return reply(502,{code:'PROVIDER'});
      }finally{clearTimeout(timer);}
      const transcript=(result.text??'').trim();
      if(!transcript)return reply(422,{code:'NO_SPEECH'});
      const split=splitByChild(transcript,await deps.loadRoster(note));
      const saved=await deps.saveDraft({note,transcript,language:result.language,items:split.items,unassigned:split.unassigned,unassignedFlag:split.unassignedFlag,batch:split.batch,flags:split.flags});
      await deps.deleteAudio(note.audioPath).catch(async()=>{await deps.queueDeletion?.(note.audioPath).catch(()=>{});});
      return reply(200,{draftId:saved.draftId,noteId:note.id,transcript,language:result.language,items:split.items,unassigned:split.unassigned,unassignedFlag:split.unassignedFlag,batch:split.batch,flags:split.flags});
    }catch{return reply(502,{code:'UNAVAILABLE'});}
  };
}
