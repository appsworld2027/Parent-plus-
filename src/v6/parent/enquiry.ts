// A parent's enquiry: checked here and again in the database (submit_page_enquiry, candidate 202612232120), which holds the limits.
import type { AppTextKey } from '../../library';
import { checkEnquiryConsent, cleanPhone, hasContact, type RpcLike } from '../../visitors/rules';

export type Enquiry = { parent: string; age: string; phone: string; message: string; agree: boolean };
export type EnquiryErrors = Partial<Record<keyof Enquiry, AppTextKey>>;
export const MESSAGE_MAX = 200;
export function checkEnquiry(e: Enquiry): EnquiryErrors {
  const out: EnquiryErrors = {}, name = e.parent.trim(), age = e.age.trim();
  if (!name || [...name].length > 40) out.parent = 'par_enq.error-name'; else if (hasContact(name)) out.parent = 'par_enq.error-contact';
  if (!/^\d{1,2}$/.test(age) || Number(age) < 2 || Number(age) > 17) out.age = 'par_enq.error-age';
  if (!cleanPhone(e.phone)) out.phone = 'par_enq.error-phone';
  if (hasContact(e.message)) out.message = 'par_enq.error-contact';
  if (checkEnquiryConsent(e.agree, '')) out.agree = 'par_enq.error-agree';
  return out;
}
export async function sendEnquiry(c: RpcLike | null | undefined, ref: string, e: Enquiry): Promise<boolean> {
  if (!c || Object.keys(checkEnquiry(e)).length) return false;
  try { const r = await c.rpc('submit_page_enquiry', { p_ref: ref, parent_in: e.parent.trim(), age_in: Number(e.age.trim()), phone_in: cleanPhone(e.phone), message_in: e.message.trim() }); return !r.error && r.data === true; } catch { return false; }
}
