import {describe,expect,it,vi} from 'vitest';
import {splitByChild} from '../supabase/functions/voice-draft/splitByChild';
import {selectTranscriber,createFreeTranscriber,createPaidTranscriber} from '../supabase/functions/voice-draft/transcriber';

const roster=[{id:'a',name:'Aanya Rao'},{id:'k',name:'Kabir Shah'},{id:'r1',name:'Riya Menon'},{id:'r2',name:'Riya Das'},{id:'h',name:'आरव शर्मा'}];

describe('splitByChild',()=>{
  it('assigns a sentence to the named child',()=>{
    const r=splitByChild('Aanya did well today. Kabir needs more practice.',roster);
    expect(r.items).toEqual([{studentId:'a',text:'Aanya did well today.'},{studentId:'k',text:'Kabir needs more practice.'}]);
    expect(r.unassigned).toBe('');
  });
  it('matches full names case-insensitively',()=>{
    expect(splitByChild('kabir shah finished the worksheet.',roster).items[0].studentId).toBe('k');
  });
  it('shared first name becomes unassigned for the tutor to choose',()=>{
    const r=splitByChild('Riya was distracted.',roster);
    expect(r.items).toEqual([]);
    expect(r.unassigned).toContain('Riya was distracted.');
  });
  it('full name disambiguates a shared first name',()=>{
    expect(splitByChild('Riya Das improved.',roster).items).toEqual([{studentId:'r2',text:'Riya Das improved.'}]);
  });
  it('text with no names and no group word goes to unassigned; a group remark goes to the batch note (P35 decision)',()=>{
    const r=splitByChild('Something happened at four.',roster);
    expect(r.items).toEqual([]);expect(r.unassigned).toBe('Something happened at four.');expect(r.batch).toBe('');
    expect(splitByChild('The class was noisy.',roster)).toMatchObject({items:[],unassigned:'',batch:'The class was noisy.'});
  });
  it('does not guess nicknames or partial words',()=>{
    expect(splitByChild('Kabbu and Aanyas friend did well.',roster).items).toEqual([]);
  });
  it('handles Hindi',()=>{
    const r=splitByChild('आरव ने आज अच्छा किया। कक्षा शांत थी।',roster);
    expect(r.items).toEqual([{studentId:'h',text:'आरव ने आज अच्छा किया।'}]);
    expect(r.unassigned).toBe('');expect(r.batch).toBe('कक्षा शांत थी।');
  });
  it('a sentence naming two children goes to unassigned, never to both parents (tutor decides)',()=>{
    const r=splitByChild('Aanya and Kabir worked together. Aanya hit Kabir.',roster);
    expect(r.items).toEqual([]);
    expect(r.unassigned).toBe('Aanya and Kabir worked together. Aanya hit Kabir.');
  });
  it('a full name does not settle a second, bare use of the shared first name in the same sentence',()=>{
    const r=splitByChild('Riya Das hit Riya.',roster);
    expect(r.items).toEqual([]);expect(r.unassigned).toBe('Riya Das hit Riya.');
  });
  it('a two-child sentence does not stop other sentences being assigned',()=>{
    const r=splitByChild('Aanya and Kabir worked together. Aanya did well.',roster);
    expect(r.items).toEqual([{studentId:'a',text:'Aanya did well.'}]);
    expect(r.unassigned).toBe('Aanya and Kabir worked together.');
  });
  it('empty roster and empty text',()=>{
    expect(splitByChild('Hello there.',[]).unassigned).toBe('Hello there.');
    expect(splitByChild('',roster)).toEqual({items:[],unassigned:'',batch:'',flags:[]});
  });
});

describe('selectTranscriber',()=>{
  const ok=()=>Promise.resolve(new Response(JSON.stringify({text:' hi ',language:'en'})));
  it('returns null without a key',()=>{expect(selectTranscriber({})).toBeNull();});
  it('returns the free adapter by default and calls Groq with bearer key',async()=>{
    const f=vi.fn((..._a:unknown[])=>ok());const t=selectTranscriber({GROQ_API_KEY:'k1',DEEPGRAM_API_KEY:'k2'},f as unknown as typeof fetch)!;
    expect(await t.transcribe(new Uint8Array([1]),'audio/webm')).toEqual({text:'hi',language:'en'});
    expect(f.mock.calls[0][0]).toContain('groq.com');
    expect((f.mock.calls[0][1] as RequestInit).headers).toEqual({Authorization:'Bearer k1'});
  });
  it('never returns paid unless VOICE_PAID_ENABLED=true',async()=>{
    for(const flag of [undefined,'','false','1','TRUE']){
      const f=vi.fn((..._a:unknown[])=>ok());const t=selectTranscriber({VOICE_PAID_ENABLED:flag,DEEPGRAM_API_KEY:'k2'},f as unknown as typeof fetch);
      expect(t).toBeNull();expect(f).not.toHaveBeenCalled();
    }
  });
  it('returns paid when flag is true, with training opt-out',async()=>{
    const f=vi.fn((..._a:unknown[])=>Promise.resolve(new Response(JSON.stringify({results:{channels:[{alternatives:[{transcript:'yo'}],detected_language:'hi'}]}}))));
    const t=selectTranscriber({VOICE_PAID_ENABLED:'true',DEEPGRAM_API_KEY:'k2'},f as unknown as typeof fetch)!;
    expect(await t.transcribe(new Uint8Array([1]),'audio/webm')).toEqual({text:'yo',language:'hi'});
    expect(String(f.mock.calls[0][0])).toContain('mip_opt_out=true');
  });
  it('fake transcriber only with VOICE_FAKE_TRANSCRIBER=true, never paid, never network',async()=>{
    const f=vi.fn((..._a:unknown[])=>ok());
    for(const flag of [undefined,'','false','1','TRUE'])expect(selectTranscriber({VOICE_FAKE_TRANSCRIBER:flag},f as unknown as typeof fetch)).toBeNull();
    const t=selectTranscriber({VOICE_FAKE_TRANSCRIBER:'true',VOICE_PAID_ENABLED:'true',DEEPGRAM_API_KEY:'k'},f as unknown as typeof fetch)!;
    const r=await t.transcribe(new Uint8Array([1]),'audio/webm');
    expect(r.language).toBe('en');expect(r.text).toMatch(/^Fictional/);expect(f).not.toHaveBeenCalled();
  });
  it('adapters throw on provider error',async()=>{
    const bad=(()=>Promise.resolve(new Response('{}',{status:500}))) as unknown as typeof fetch;
    await expect(createFreeTranscriber('k',bad).transcribe(new Uint8Array([1]),'audio/webm')).rejects.toThrow();
    await expect(createPaidTranscriber('k',bad).transcribe(new Uint8Array([1]),'audio/webm')).rejects.toThrow();
  });
});

describe('one note per child (G2 fix 6)',()=>{
  it('joins every sentence about one child into a single note in order',()=>{
    const r=splitByChild('Aanya did well today. Kabir needs practice. Aanya also helped a friend.',roster);
    expect(r.items).toEqual([{studentId:'a',text:'Aanya did well today. Aanya also helped a friend.'},{studentId:'k',text:'Kabir needs practice.'}]);
  });
  it('never merges a safety sentence into the note that goes to the parent',()=>{
    const r=splitByChild('Aanya read well. Aanya twisted her ankle. Aanya finished her sums.',roster);
    const parent=r.items.filter(i=>i.studentId==='a'&&!i.flag);const safety=r.items.filter(i=>i.studentId==='a'&&i.flag==='injury');
    expect(parent).toEqual([{studentId:'a',text:'Aanya read well. Aanya finished her sums.'}]);
    expect(safety).toEqual([{studentId:'a',text:'Aanya twisted her ankle.',flag:'injury'}]);
  });
  it('merges wording flags into the child note and keeps the first flag',()=>{
    const r2=splitByChild('Kabir is lazy. Kabir finished early.',roster);
    expect(r2.items).toEqual([{studentId:'k',text:'Kabir is lazy. Kabir finished early.',flag:'label-word'}]);
  });
});
