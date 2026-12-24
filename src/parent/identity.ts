import { staleCode } from '../auth/requestBudget';
import {supabase} from '../auth/client';
import {shipped,type Words} from '../library';
export type ParentRequest={id:string;academy_id:string;student_id:string;child_id:string;parent_user_id:string;guardian_email:string;parent_name:string;child_name:string;born_on:string|null;status:'pending'|'approved'|'rejected'|'cancelled';link_id:string|null};
export type CoachRequest={id:string;student_id:string;student_name:string;parent_user_id:string;guardian_email:string;parent_name:string;child_name:string;born_on:string|null;requested_at:string};
export async function coachRequests(academy:string):Promise<CoachRequest[]>{
  if(!supabase)throw new Error('Unavailable');const result=await supabase.rpc('get_coach_parent_requests',{target_academy:academy});if(result.error)throw result.error;return result.data??[];
}
export function identityFailure(error:unknown,t:Words=shipped){
  const code=error&&typeof error==='object'&&'code'in error?String(error.code):'';
  if(['PGRST202','PGRST205','42P01'].includes(code))return t('student.link-not-enabled');
  if(staleCode(code))return t('student.link-details-changed');
  if(code==='22023')return t('student.link-unavailable');
  if(code==='42501')return t('student.link-wrong-account');
  return t('student.link-not-confirmed');
}
