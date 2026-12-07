// P121: a fake Supabase client for "who reads batch names how". A Coach gets NO rows from public.batches (the row policy of
// candidate 202612070320) and reads names through staff_batch_list; Owner and Admin read the table. Fictional data only.
export type StaffFake = { role: string | null; user: string; tables: string[]; rpcs: string[]; listError: boolean; sessionStart?: string };
export function staffBatchClient(state: StaffFake) {
  const ROW = { id: 'b1', name: 'Fictional Clay', academy_id: 'ac', archived_at: null, room: 'R1', monthly_fee_paise: 150000, instructor: null };
  const rows = (table: string): unknown[] => {
    if (table === 'batches') return state.role === 'coach' ? [] : [ROW];
    if (table === 'class_sessions') return state.sessionStart ? [{ id: 's1', batch_id: 'b1', starts_at: state.sessionStart, ends_at: new Date(Date.parse(state.sessionStart) + 3_600_000).toISOString(), room: 'R1', status: 'scheduled', attendance_revision: 0 }] : [];
    if (table === 'visitor_requests') return [{ id: 'v1', child_name: 'Fictional Ria', guardian_phone: '9876543210', note: null, status: 'new', created_at: '2026-12-07T00:00:00Z', batch_id: 'b1', kind: 'trial', child_age: 6, parent_first_name: 'Fictional Anita', trial_request_id: null }];
    return [];
  };
  const from = (table: string) => {
    state.tables.push(table);
    const q: any = {};
    for (const m of ['select', 'eq', 'neq', 'gte', 'lte', 'lt', 'gt', 'is', 'in', 'order', 'limit', 'range']) q[m] = () => q;
    q.maybeSingle = async () => ({ data: rows(table)[0] ?? null, error: null });
    q.then = (ok: (v: unknown) => unknown, bad?: (e: unknown) => unknown) => Promise.resolve({ data: rows(table), error: null }).then(ok, bad);
    return q;
  };
  const rpc = async (name: string) => {
    state.rpcs.push(name);
    if (name === 'staff_role') return { data: state.role, error: null };
    if (name === 'staff_batch_list') return state.listError ? { data: null, error: { code: '42501', message: 'Academy unavailable' } } : { data: [{ id: 'b1', name: 'Fictional Clay', room: null, instructor: null }], error: null };
    if (name === 'my_staff_academy') return { data: state.role === 'coach' || state.role === 'admin' ? [{ id: 'ac', name: 'Fictional Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: state.role }] : [], error: null };
    return { data: [], error: null };
  };
  const auth = { getSession: async () => ({ data: { session: { user: { id: state.user } } }, error: null }) };
  return { from, rpc, auth, functions: { invoke: async () => ({ data: null, error: null }) }, storage: { from: () => ({ upload: async () => ({ error: null }) }) } };
}
export const freshStaff = (role: string | null, user = 'u1'): StaffFake => ({ role, user, tables: [], rpcs: [], listError: false });
