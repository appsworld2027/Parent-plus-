// Speech-to-text adapter. Free (Groq whisper-large-v3-turbo) is the default; Paid
// (Deepgram Nova-3, mip_opt_out) is returned only when VOICE_PAID_ENABLED=true.
// Keys come from the environment only. Transcript text is never logged here.
export interface Transcriber{transcribe(audio:Uint8Array,mime:string,signal?:AbortSignal):Promise<{text:string;language:string}>}
export type VoiceEnv={VOICE_FAKE_TRANSCRIBER?:string;VOICE_PAID_ENABLED?:string;GROQ_API_KEY?:string;DEEPGRAM_API_KEY?:string};
export class ProviderError extends Error{constructor(public status:number){super('provider');}}
const ext=(mime:string)=>mime.includes('webm')?'webm':mime.includes('ogg')?'ogg':mime.includes('mp4')||mime.includes('m4a')?'m4a':mime.includes('wav')?'wav':'mp3';
export function createFreeTranscriber(key:string,requestFetch:typeof fetch=fetch):Transcriber{
  return{async transcribe(audio,mime,signal){
    const form=new FormData();
    form.append('file',new Blob([audio as BlobPart],{type:mime}),`note.${ext(mime)}`);
    form.append('model','whisper-large-v3-turbo');form.append('response_format','verbose_json');
    const res=await requestFetch('https://api.groq.com/openai/v1/audio/transcriptions',{method:'POST',headers:{Authorization:`Bearer ${key}`},body:form,signal});
    if(!res.ok)throw new ProviderError(res.status);
    const body=await res.json();
    return{text:typeof body.text==='string'?body.text.trim():'',language:typeof body.language==='string'?body.language:''};
  }};
}
export function createPaidTranscriber(key:string,requestFetch:typeof fetch=fetch):Transcriber{
  return{async transcribe(audio,mime,signal){
    const res=await requestFetch('https://api.deepgram.com/v1/listen?model=nova-3&language=multi&mip_opt_out=true&detect_language=true',{method:'POST',headers:{Authorization:`Token ${key}`,'Content-Type':mime},body:audio as BodyInit,signal});
    if(!res.ok)throw new ProviderError(res.status);
    const body=await res.json();const channel=body?.results?.channels?.[0];const alt=channel?.alternatives?.[0];
    return{text:typeof alt?.transcript==='string'?alt.transcript.trim():'',language:channel?.detected_language??''};
  }};
}
// Development only: fixed fictional text, no provider, no network. Active only when VOICE_FAKE_TRANSCRIBER is exactly 'true'.
export function createFakeTranscriber():Transcriber{return{async transcribe(){return{text:'Fictional sample feedback from the test transcriber. Nothing was recognised from the recording.',language:'en'};}};}
export function selectTranscriber(env:VoiceEnv,requestFetch:typeof fetch=fetch):Transcriber|null{
  if(env.VOICE_FAKE_TRANSCRIBER==='true')return createFakeTranscriber();
  if(env.VOICE_PAID_ENABLED==='true'&&env.DEEPGRAM_API_KEY)return createPaidTranscriber(env.DEEPGRAM_API_KEY,requestFetch);
  return env.GROQ_API_KEY&&env.VOICE_PAID_ENABLED!=='true'?createFreeTranscriber(env.GROQ_API_KEY,requestFetch):null;
}
