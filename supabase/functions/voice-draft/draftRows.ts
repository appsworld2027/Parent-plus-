// Builds the draft_items list for save_voice_draft (candidate 202612050030; signature unchanged). Pure, no Deno APIs.
// QA-DEF-1904: each unassigned sentence is its own row (studentId null, scope student), so the review shows one
// "Needs assigning" card per sentence and the tutor can send each to a different child. Item ids become observation ids,
// which is why this split happens here and never on the client. Safety-flagged loose text stays one flagged row.
import {SAFETY_FLAGS,flagsOf,type SplitItem} from './splitByChild.ts';
export type DraftRow={studentId:string|null;text:string;flag?:string|null;scope?:'batch'};
const SENTENCE=/[^.!?।\n]+[.!?।]*/g;
export function draftRows(input:{items:SplitItem[];unassigned:string;unassignedFlag?:string;batch:string},flagged:(sentence:string)=>string[]=flagsOf):{rows:DraftRow[];unassignedText:string}{
  const rows:DraftRow[]=input.items.map(i=>({studentId:i.studentId,text:i.text,flag:i.flag??null}));
  if(input.batch)rows.push({studentId:null,text:input.batch,scope:'batch'});
  const loose=input.unassigned.trim();
  // Safety-flagged loose text stays one coach-only row. A wording flag (ranking, label-word) does not stop the split:
  // each sentence is its own card and keeps only its own flag (P28 review of #364).
  if(loose&&input.unassignedFlag&&(SAFETY_FLAGS as readonly string[]).includes(input.unassignedFlag))rows.push({studentId:null,text:loose,flag:input.unassignedFlag});
  else if(loose)for(const s of (loose.match(SENTENCE)??[]).map(x=>x.trim()).filter(Boolean))rows.push({studentId:null,text:s,flag:flagged(s)[0]??null});
  return{rows,unassignedText:''};
}
