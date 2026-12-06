// QA-DEF-1902 (P105): "Type instead" stays in the Speak flow. Typed text goes to voice-draft as {note, text}: no audio,
// no transcriber, no quota (no provider cost), the same splitter and the same draft save as a recording.
import {describe,expect,it,vi} from 'vitest';
import {createVoiceHandler,type VoiceDeps,type VoiceNote} from '../supabase/functions/voice-draft/handler';

const uid='11111111-1111-4111-8111-111111111111',noteId='22222222-2222-4222-8222-222222222222';
const note:VoiceNote={id:noteId,academyId:'33333333-3333-4333-8333-333333333333',ownerId:uid,batchId:'b',sessionDate:null,audioPath:'a/b.audio',mime:'audio/webm'};
function make(over:Partial<VoiceDeps>={}){
  const deps:VoiceDeps={
    transcriber:{transcribe:vi.fn(async()=>({text:'x.',language:'en'}))},
    verifyUser:vi.fn(async()=>({id:uid})),getNote:vi.fn(async()=>note),reserveQuota:vi.fn(async()=>'ok' as const),
    loadAudio:vi.fn(async()=>new Uint8Array([1])),loadRoster:vi.fn(async()=>[{id:'r',name:'Ria Sen'},{id:'a',name:'Aarav Rao'}]),
    saveDraft:vi.fn(async()=>({draftId:'d1'})),deleteAudio:vi.fn(async()=>{}),queueDeletion:vi.fn(async()=>{}),...over};
  return deps;
}
const call=(deps:VoiceDeps,body:unknown)=>createVoiceHandler(deps)(new Request('https://x/voice-draft',{method:'POST',headers:{Authorization:'Bearer tok','Content-Type':'application/json'},body:JSON.stringify(body)}));

describe('voice-draft typed text',()=>{
  it('splits typed text by child without audio, transcriber or quota',async()=>{
    const d=make();const r=await call(d,{note:noteId,text:'  Ria read well. Aarav finished his sums.  '});
    expect(r.status).toBe(200);
    const b=await r.json();expect(b.items).toEqual([{studentId:'r',text:'Ria read well.'},{studentId:'a',text:'Aarav finished his sums.'}]);
    expect(b.transcript).toBe('Ria read well. Aarav finished his sums.');
    expect(d.transcriber!.transcribe).not.toHaveBeenCalled();expect(d.loadAudio).not.toHaveBeenCalled();expect(d.reserveQuota).not.toHaveBeenCalled();expect(d.deleteAudio).not.toHaveBeenCalled();
    expect(d.saveDraft).toHaveBeenCalledTimes(1);
  });
  it('still checks the owner before anything else',async()=>{
    const d=make({getNote:vi.fn(async()=>({...note,ownerId:'99999999-9999-4999-8999-999999999999'}))});
    expect((await call(d,{note:noteId,text:'Ria read well.'})).status).toBe(403);expect(d.saveDraft).not.toHaveBeenCalled();
  });
  it('400 INVALID_TEXT for blank or over-long text; nothing saved',async()=>{
    const d=make();
    for(const text of ['   ','x'.repeat(5001),42]){const r=await call(d,{note:noteId,text});expect(r.status).toBe(400);expect((await r.json()).code).toBe('INVALID_TEXT');}
    expect(d.saveDraft).not.toHaveBeenCalled();
  });
  it('works with no transcriber configured (typing needs no provider)',async()=>{
    expect((await call(make({transcriber:null}),{note:noteId,text:'Ria read well.'})).status).toBe(200);
  });
});
describe('voice-draft body shape (P28 review of #364)',()=>{
  it('a JSON body that is not an object is a 400, not a 502',async()=>{
    for(const body of [42,'x',null,true]){const r=await call(make(),body);expect(r.status).toBe(400);}
  });
});
