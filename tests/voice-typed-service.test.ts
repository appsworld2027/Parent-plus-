// QA-DEF-1902 (P105): typed text makes a voice note with no upload, then asks voice-draft to split {note, text}.
import {describe,expect,it,vi} from 'vitest';
vi.mock('../src/auth/client',()=>({supabase:null}));
import {createTypedVoiceNote,requestTypedDraft,type VoiceClient} from '../src/voice/service';
const client=(over:Partial<VoiceClient>={}):VoiceClient=>({batchAcademy:vi.fn(async()=>'ac'),rpc:vi.fn(async()=>'n1'),upload:vi.fn(async()=>{}),invoke:vi.fn(async()=>({draftId:'d1',transcript:'t',items:[],unassigned:''})),...over});
describe('typed voice draft',()=>{
  it('creates the note with no upload',async()=>{
    const c=client();expect(await createTypedVoiceNote('ba',c)).toEqual({voiceNoteId:'n1'});
    expect(c.rpc).toHaveBeenCalledWith('create_voice_note',expect.objectContaining({target_academy:'ac',target_batch:'ba',seconds:1}));expect(c.upload).not.toHaveBeenCalled();
  });
  it('a failed create says the text is kept',async()=>{
    await expect(createTypedVoiceNote('ba',client({rpc:vi.fn(async()=>{throw new Error('x');})}))).rejects.toThrow('Your text is kept');
  });
  it('sends note and text to voice-draft; a give-up is marked late so the caller can look for the draft',async()=>{
    const c=client();await requestTypedDraft('n1','Ria read.',c);expect(c.invoke).toHaveBeenCalledWith('voice-draft',{note:'n1',text:'Ria read.'});
    const e=await requestTypedDraft('n1','x',client({invoke:vi.fn(async()=>{throw Object.assign(new Error('f'),{name:'FunctionsFetchError'});})})).catch(x=>x);
    expect(e.message).toContain('Your text is kept');expect(e.late).toBe(true);
  });
});
