// QA-DEF-1904 (P105): "Needs assigning (2)" showed ONE card holding both sentences. The v4 oracle S-22 T6 wants one
// card per unknown sentence, and item ids become observation ids, so the split happens on the server, not the client.
import {describe,expect,it} from 'vitest';
import {draftRows} from '../supabase/functions/voice-draft/draftRows';

const base={items:[{studentId:'r',text:'Ria did well.'}],unassigned:'',batch:''};
describe('draftRows',()=>{
  it('saves each unassigned sentence as its own row with no child, and sends no unassigned_text',()=>{
    const out=draftRows({...base,unassigned:'Chhotu forgot his book. She also helped tidy up.'});
    expect(out.rows).toEqual([
      {studentId:'r',text:'Ria did well.',flag:null},
      {studentId:null,text:'Chhotu forgot his book.',flag:null},
      {studentId:null,text:'She also helped tidy up.',flag:null},
    ]);
    expect(out.unassignedText).toBe('');
  });
  it('keeps Hindi sentence ends (।) apart',()=>{
    expect(draftRows({...base,items:[],unassigned:'छोटू ने अच्छा किया। वह देर से आया।'}).rows.map(r=>r.text)).toEqual(['छोटू ने अच्छा किया।','वह देर से आया।']);
  });
  it('keeps flagged loose text as one flagged row (safety review stays whole)',()=>{
    const out=draftRows({...base,items:[],unassigned:'Someone fell. Someone cried.',unassignedFlag:'injury'});
    expect(out.rows).toEqual([{studentId:null,text:'Someone fell. Someone cried.',flag:'injury'}]);
    expect(out.unassignedText).toBe('');
  });
  it('adds the group note as a batch row and nothing for empty loose text',()=>{
    expect(draftRows({...base,batch:'Everyone worked hard.'}).rows).toEqual([{studentId:'r',text:'Ria did well.',flag:null},{studentId:null,text:'Everyone worked hard.',scope:'batch'}]);
    expect(draftRows({...base,unassigned:'   '}).rows).toHaveLength(1);
  });
});
