import {afterEach,describe,expect,it,vi} from 'vitest';
import {createVoiceHandler,type VoiceDeps,type VoiceNote} from '../supabase/functions/voice-draft/handler';

const uid='11111111-1111-4111-8111-111111111111',noteId='22222222-2222-4222-8222-222222222222';
const note:VoiceNote={id:noteId,academyId:'33333333-3333-4333-8333-333333333333',ownerId:uid,batchId:'b',sessionDate:'2026-12-04',audioPath:'a/b.webm',mime:'audio/webm'};
const SECRET='Aanya was rude to Kabir';
function make(over:Partial<VoiceDeps>={}){
  const deps:VoiceDeps={
    transcriber:{transcribe:vi.fn(async()=>({text:`${SECRET}.`,language:'en'}))},
    verifyUser:vi.fn(async()=>({id:uid})),
    getNote:vi.fn(async()=>note),
    reserveQuota:vi.fn(async()=>'ok' as const),
    loadAudio:vi.fn(async()=>new Uint8Array([1,2,3])),
    loadRoster:vi.fn(async()=>[{id:'a',name:'Aanya Rao'}]),
    saveDraft:vi.fn(async()=>({draftId:'d1'})),
    deleteAudio:vi.fn(async()=>{}),
    queueDeletion:vi.fn(async()=>{}),
    ...over};
  return deps;
}
const call=(deps:VoiceDeps,headers:Record<string,string>={Authorization:'Bearer tok'},body:unknown={note:noteId})=>
  createVoiceHandler(deps)(new Request('https://x/voice-draft',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)}));

afterEach(()=>vi.restoreAllMocks());

describe('voice-draft handler',()=>{
  it('401 without bearer, before any provider call',async()=>{
    const d=make();expect((await call(d,{})).status).toBe(401);
    expect(d.transcriber!.transcribe).not.toHaveBeenCalled();expect(d.verifyUser).not.toHaveBeenCalled();
  });
  it('401 when token is rejected',async()=>{
    const d=make({verifyUser:vi.fn(async()=>null)});expect((await call(d)).status).toBe(401);
  });
  it('403 for a non-owner and missing note',async()=>{
    expect((await call(make({getNote:vi.fn(async()=>({...note,ownerId:'44444444-4444-4444-8444-444444444444'}))}))).status).toBe(403);
    expect((await call(make({getNote:vi.fn(async()=>null)}))).status).toBe(403);
  });
  it('400 for a bad note id; 503 when no transcriber',async()=>{
    expect((await call(make(),undefined,{note:'x'})).status).toBe(400);
    expect((await call(make({transcriber:null}))).status).toBe(503);
  });
  it('413 over the byte cap',async()=>{
    const d=make({loadAudio:vi.fn(async()=>'too_large' as const)});
    expect((await call(d)).status).toBe(413);expect(d.transcriber!.transcribe).not.toHaveBeenCalled();
  });
  it('400 for non-audio or empty audio',async()=>{
    expect((await call(make({getNote:vi.fn(async()=>({...note,mime:'image/png'}))}))).status).toBe(400);
    expect((await call(make({loadAudio:vi.fn(async()=>new Uint8Array())}))).status).toBe(400);
  });
  it('429 on quota limits',async()=>{
    const r=await call(make({reserveQuota:vi.fn(async()=>'limit_month' as const)}));
    expect(r.status).toBe(429);expect((await r.json()).code).toBe('LIMIT_MONTH');
  });
  it('stops its time limit once the provider has answered or refused, so nothing of a request is left waiting',async()=>{
    for(const transcribe of [async()=>({text:'Riya did well',language:'en'}),async()=>{throw new Error('refused');}]){
      let limit:AbortSignal|undefined;const d=make({timeoutMs:30,transcriber:{transcribe:(_a:unknown,_m:unknown,s:AbortSignal)=>{limit=s;return transcribe();}} as never});
      await call(d);await new Promise(r=>setTimeout(r,80));expect(limit).toBeDefined();expect(limit!.aborted).toBe(false);
    }
  });
  it('504 on timeout and nothing written',async()=>{
    const d=make({timeoutMs:20,transcriber:{transcribe:()=>new Promise(()=>{})}});
    expect((await call(d)).status).toBe(504);expect(d.saveDraft).not.toHaveBeenCalled();expect(d.deleteAudio).not.toHaveBeenCalled();
  });
  it('502 on provider failure; 422 on empty speech; audio kept for retry',async()=>{
    const bad=make({transcriber:{transcribe:async()=>{throw new Error(SECRET);}}});
    expect((await call(bad)).status).toBe(502);expect(bad.deleteAudio).not.toHaveBeenCalled();
    const empty=make({transcriber:{transcribe:async()=>({text:'  ',language:'en'})}});
    expect((await call(empty)).status).toBe(422);expect(empty.saveDraft).not.toHaveBeenCalled();
  });
  it('writes transcript and draft, deletes audio after success',async()=>{
    const d=make();const r=await call(d);const b=await r.json();
    expect(r.status).toBe(200);expect(b.draftId).toBe('d1');
    expect(b.items).toEqual([{studentId:'a',text:`${SECRET}.`}]);
    expect(d.saveDraft).toHaveBeenCalledWith(expect.objectContaining({transcript:`${SECRET}.`}));
    expect(d.deleteAudio).toHaveBeenCalledWith('a/b.webm');
  });
  it('keeps the draft when audio deletion fails',async()=>{
    expect((await call(make({deleteAudio:vi.fn(async()=>{throw new Error('x');})}))).status).toBe(200);
  });
  it('502 UNAVAILABLE when saving fails, audio kept',async()=>{
    const d=make({saveDraft:vi.fn(async()=>{throw new Error('db');})});
    expect((await call(d)).status).toBe(502);expect(d.deleteAudio).not.toHaveBeenCalled();
  });
  it('never logs transcript text',async()=>{
    const spies=[vi.spyOn(console,'log'),vi.spyOn(console,'error'),vi.spyOn(console,'warn'),vi.spyOn(console,'info')];
    await call(make());await call(make({transcriber:{transcribe:async()=>{throw new Error(SECRET);}}}));
    for(const s of spies)expect(JSON.stringify(s.mock.calls)).not.toContain('Aanya');
  });
});

describe('audio cleanup (G2 fix 1 and 3)',()=>{
  it('a failed blob delete is queued for the retention sweep, not swallowed, and the draft is still returned',async()=>{
    const d=make({deleteAudio:vi.fn(async()=>{throw new Error('storage down');})});
    const res=await call(d);expect(res.status).toBe(200);
    expect(d.queueDeletion).toHaveBeenCalledWith(note.audioPath);
  });
  it('a successful delete queues nothing',async()=>{
    const d=make();await call(d);expect(d.queueDeletion).not.toHaveBeenCalled();
  });
  it('if even queueing fails the draft is still returned (the 24 hour expiry still catches the blob)',async()=>{
    const d=make({deleteAudio:vi.fn(async()=>{throw new Error('x');}),queueDeletion:vi.fn(async()=>{throw new Error('y');})});
    expect((await call(d)).status).toBe(200);
  });
  it('a provider failure keeps the audio so the tutor can retry or delete it',async()=>{
    const d=make({transcriber:{transcribe:vi.fn(async()=>{throw new Error('provider');})}});
    expect((await call(d)).status).toBe(502);
    expect(d.deleteAudio).not.toHaveBeenCalled();
  });
});
