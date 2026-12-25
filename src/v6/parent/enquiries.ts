// The coach's enquiries: rows of visitor_requests, which only the coach they were sent to can read. The request and its limits are the earlier app's.
import { markSeen, sortRequests, type RpcLike, type VisitorRequest } from '../../visitors/rules';

type Res = { data: unknown; error: unknown; count?: number | null };
type Query = PromiseLike<Res> & { select(c: string, o?: object): Query; eq(c: string, v: string): Query; order(c: string, o: object): Query; limit(n: number): Query };
export type EnquiryClient = RpcLike & { from(table: string): unknown };
const COLUMNS = 'id,child_name,guardian_phone,note,status,created_at,child_age,parent_first_name';
export type Row = Pick<VisitorRequest, 'id' | 'child_name' | 'guardian_phone' | 'note' | 'status' | 'created_at' | 'child_age' | 'parent_first_name'>;

/** New ones first, so a pile of answered enquiries never hides one. */
export async function loadEnquiries(c: EnquiryClient | null): Promise<Row[]> {
  if (!c) throw new Error('Client unavailable');
  const read = (status: string, ascending: boolean, limit: number) => (c.from('visitor_requests') as Query).select(COLUMNS).eq('status', status).order('created_at', { ascending }).limit(limit);
  const [fresh, seen] = await Promise.all([read('new', true, 100), read('seen', false, 50)]);
  if (fresh.error || seen.error) throw fresh.error ?? seen.error;
  return sortRequests([...(fresh.data as VisitorRequest[] ?? []), ...(seen.data as VisitorRequest[] ?? [])]);
}
/** How many wait for an answer (Menu, Notifications). 0 when it cannot be read. */
export async function countNewEnquiries(c: EnquiryClient | null): Promise<number> {
  try { const r = await (c!.from('visitor_requests') as Query).select('id', { count: 'exact', head: true }).eq('status', 'new'); return r.error ? 0 : r.count ?? 0; } catch { return 0; }
}
export const answered = (c: EnquiryClient | null, r: Row): Promise<unknown> => (r.status === 'new' ? markSeen(c, r.id) : Promise.resolve());
/** Off the coach's list; the sender is told nothing. */
export async function dismiss(c: EnquiryClient | null, r: Row): Promise<boolean> {
  try { const a = await c!.rpc('v6_dismiss_enquiry', { target_request: r.id }); return !a.error && a.data === true; } catch { return false; }
}
/** An Indian mobile number written without its country code. */
export const withCountry = (phone: string) => (phone.startsWith('+') ? phone : /^[6-9]\d{9}$/.test(phone) ? `+91${phone}` : phone);
