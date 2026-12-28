import { assertWithinPages } from '../shared/paging';
import { supabase } from '../auth/client';
import type { Family, ParentData, ParentPermission } from './model';
/** A database without V6.6 does not know the function; nothing else counts as that. */
const unknown=(error:{code?:string}|null)=>['PGRST202','42883'].includes(error?.code??'');
async function loadChoices():Promise<{rows:ParentPermission[];ai:boolean}> {
  const next=await supabase!.rpc('get_parent_media_choices');
  if(!next.error)return {rows:next.data??[],ai:true};
  if(!unknown(next.error))throw next.error;
  const earlier=await supabase!.rpc('get_parent_media_permissions');if(earlier.error)throw earlier.error;return {rows:earlier.data??[],ai:false};
}
export type MediaChoices={photos:boolean;videos:boolean;sharing:boolean;ai:boolean};
/** `aiChoice`: from ParentData. The earlier function cannot carry the answer about AI. */
export async function saveMediaChoices(link:string,answers:MediaChoices,aiChoice:boolean) {
  if(!supabase)throw new Error('Unavailable');
  const {photos,videos,sharing,ai}=answers,result=aiChoice?await supabase.rpc('parent_media_choices',{p_link:link,p_photos:photos,p_videos:videos,p_sharing:sharing,p_ai_notes:ai}):await supabase.rpc('parent_media_permission',{target_link:link,photos,videos,sharing});
  if(result.error)throw result.error;
}
export async function loadFamily(owner:string):Promise<Family|null> {
  if(!supabase)throw new Error('Unavailable');
  const result=await supabase.from('parent_families').select('id,owner_id,parent_name,name,timezone').eq('owner_id',owner).maybeSingle();
  if(result.error)throw result.error;return result.data;
}
export async function createFamily(owner:string,id:string,parentName:string,familyName:string):Promise<Family> {
  if(!supabase)throw new Error('Unavailable');
  const result=await supabase.from('parent_families').insert({id,owner_id:owner,parent_name:parentName.trim(),name:familyName.trim(),timezone:'Asia/Kolkata'});
  if(result.error&&result.error.code!=='23505')throw result.error;
  const family=await loadFamily(owner);if(!family)throw new Error('Family not confirmed');return family;
}
export async function loadParentData(family:string):Promise<ParentData> {
  if(!supabase)throw new Error('Unavailable');
  async function rows(table:string,fields:string,scoped=true) {
    const all:unknown[]=[];
    for(let offset=0;;offset+=500){assertWithinPages(offset,500,table);
      let query=supabase!.from(table).select(fields).order('id').range(offset,offset+499);
      if(scoped)query=query.eq('family_id',family);
      const result=await query;if(result.error)throw result.error;all.push(...(result.data??[]));if((result.data?.length??0)<500)return all;
    }
  }
  const [children,moments,todos,events,links,feedback,permissions,requests]=await Promise.all([
    rows('family_children','id,family_id,name,born_on,color,archived_at'),rows('family_moments','id,family_id,child_id,note,minutes,kind,occurred_on'),
    rows('family_todos','id,family_id,child_id,title,done'),rows('family_events','id,family_id,child_id,title,starts_at,ends_at,location'),
    supabase.rpc('get_parent_coach_connections'),rows('parent_feedback_feed','id,child_id,snapshot,reviewed_at',false).then(value=>({value,failed:false}),()=>({value:[] as unknown[],failed:true})),
    loadChoices(),supabase.rpc('get_parent_connection_requests'),
  ]);
  if(links.error)throw links.error;
  const identityReady=!requests.error;
  if(requests.error&&!['PGRST202','PGRST205','42P01'].includes(requests.error.code))throw requests.error;
  return {children,moments,todos,events,identityReady,connectionRequests:requests.data??[],links:identityReady?links.data??[]:[],feedback:identityReady?feedback.value:[],feedbackFailed:identityReady&&feedback.failed,permissions:identityReady?permissions.rows:[],aiChoice:permissions.ai} as ParentData;
}
export async function saveFamilyRecord(table:'family_children'|'family_moments'|'family_todos'|'family_events',value:object) {
  if(!supabase)throw new Error('Unavailable');const result=await supabase.from(table).upsert(value,{onConflict:'id'});if(result.error)throw result.error;
}
// QA-DEF-601: form validation messages never offer a connection retry; load and save failures do.
export const PARENT_VALIDATION=/^(Alerts |Enter |Choose |Review |Use |The end|End time|Class end|This invitation|Sign in with|The Parent connection)/;
export function offersConnectionRetry(error:string) { return !!error&&!PARENT_VALIDATION.test(error); }
// QA-DEF-2101: the family stays on screen when only the coach-feedback feed failed.
export const FEED_FAILED='Coach updates could not load. Your family records are here; retry to load them.';
export function parentFailure(error:unknown) {
  const code=error&&typeof error==='object'&&'code'in error?String(error.code):'';
  return ['42P01','PGRST205','PGRST202'].includes(code)?'Your Parent workspace is not enabled yet. Your Coach records are unchanged.':'This could not be confirmed. Keep your entries and retry, or refresh your saved records before entering them again.';
}
