import type { Observation } from '../../src/observations/model';
import type { Page } from '@playwright/test';
import type { Roster } from '../../src/roster/model';
import type { ClassSession, Marks } from '../../src/classes/model';

const user = { id: '00000000-0000-0000-0000-000000000001', email: 'coach@example.test',
  aud: 'authenticated', role: 'authenticated', email_confirmed_at: '2026-01-01T00:00:00Z',
  created_at: '2026-01-01T00:00:00Z', app_metadata: {}, user_metadata: {}, identities: [] };
declare global {
  interface Window {
    __coachFixture: { academy: boolean; failCreate: boolean; calls: string[]; pkceMethods: string[]; roster: Roster; failStudent: boolean; loseStudentResponse: boolean; classes: ClassSession[]; attendance: Record<string, Marks>; failAttendance: boolean; loseAttendanceResponse: boolean; failClass: boolean; failArchive: boolean; holdAttendance: boolean; observations: Observation[]; observationRecipients: Record<string, string[]>; observationVersions: Record<string, { revision: number; note: string; status: string; saved_at: string }[]>; failObservation: boolean; loseObservationResponse: boolean; holdObservation: boolean };
  }
}
export async function backend(page: Page, options: { onboardingStep?: string | null; academy?: boolean; failLogin?: boolean; failAcademy?: boolean; unverified?: boolean; secondaryAccount?:boolean; missingRosterMigration?: boolean; readyClass?: boolean; checkinHistory?: boolean; missingClassMigration?: boolean; missingObservationMigration?: boolean } = {}) {
  // A transport fixture installed before the real app/SDK loads. No Supabase
  // request can leave this browser; authentication and storage code are unchanged.
  await page.addInitScript(({ user, options }) => {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const batchId = '00000000-0000-0000-0000-000000000031';
    const studentId = '00000000-0000-0000-0000-000000000021';
    const classId = '00000000-0000-0000-0000-000000000051';
    const roster = JSON.parse(sessionStorage.getItem('__fictional_roster') ?? 'null') ?? (options.readyClass
      ? { students: [{ id: studentId, name: 'Fictional Ria', age_years: 6, archived_at: null }], contacts: [],
          batches: [{ id: batchId, name: 'Fictional Clay Class', room: 'Room 1', monthly_fee_paise: 250000, archived_at: null }],
          enrolments: [{ id: '00000000-0000-0000-0000-000000000041', student_id: studentId, batch_id: batchId, starts_on: '2020-01-01', ends_on: null }] }
      : { students: [], contacts: [], batches: [], enrolments: [] });
    // S-37 (opt-in, `checkinHistory`): two earlier recorded classes (7 and 14 days ago) where the fictional child was absent, so "Worth a kind check-in"
    // has a fact to show. Appended after the ready class so classes[0] stays the same; off by default so specs that count classes are unchanged.
    const history = !!(options.readyClass && options.checkinHistory);
    const ago = (days: number, hhmm: string) => `${new Date(Date.parse(`${today}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10)}T${hhmm}:00.000Z`;
    const past = (n: number, days: number) => ({ id: `00000000-0000-0000-0000-00000000007${n}`, batch_id: batchId, starts_at: ago(days, '10:30'), ends_at: ago(days, '11:30'), room: 'Room 1', status: 'completed', attendance_revision: 1 });
    const teaching = JSON.parse(sessionStorage.getItem('__fictional_classes') ?? 'null') ?? {
      classes: options.readyClass ? [{ id: classId, batch_id: batchId, starts_at: `${today}T10:30:00.000Z`, ends_at: `${today}T11:30:00.000Z`, room: 'Room 1', status: 'scheduled', attendance_revision: 0 }, ...(history ? [past(1, 7), past(2, 14)] : [])] : [],
      attendance: history ? { [past(1, 7).id]: { [studentId]: 'absent' }, [past(2, 14).id]: { [studentId]: 'absent' } } : {} };
    const notes = JSON.parse(sessionStorage.getItem('__fictional_observations') ?? 'null') ?? { observations: [], recipients: {}, versions: {} };
    window.__coachFixture = { academy: options.academy ?? false, failCreate: false, calls: [], pkceMethods: [], roster, failStudent: false, loseStudentResponse: false, classes: teaching.classes, attendance: teaching.attendance, failAttendance: false, loseAttendanceResponse: false, failClass: false, failArchive: false, holdAttendance: false, observations: notes.observations, observationRecipients: notes.recipients, observationVersions: notes.versions, failObservation: false, loseObservationResponse: false, holdObservation: false };
    const selectedAccount=options.secondaryAccount?{...user,id:'00000000-0000-0000-0000-000000000002',email:'second@example.test'}:user;
    const account = options.unverified ? { ...selectedAccount, email_confirmed_at: null } : selectedAccount;
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.origin);
      if (!url.hostname.endsWith('.supabase.co')) {
        if (url.origin === window.location.origin) return original(input, init);
        throw new Error('External network is disabled in authentication tests');
      }
      const state = window.__coachFixture;
      const payload = init?.body ? JSON.parse(String(init.body)) : {};
      const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
      type HistoryRow = { session_id: string; student_id: string; version: number; previous_status: string | null; new_status: string; reason: string | null; changed_at: string };
      const fixtureHistory = (): HistoryRow[] => { const w = window as unknown as { __fixtureHistory?: HistoryRow[] }; return w.__fixtureHistory ??= []; };
      const persistRoster = () => sessionStorage.setItem('__fictional_roster', JSON.stringify(state.roster));
      const persistClasses = () => sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes: state.classes, attendance: state.attendance }));
      state.calls.push(url.pathname);
      let data: unknown = {};
      let status = 200;
      if (((window as unknown as { __failTables?: string[] }).__failTables ?? []).some(table => url.pathname.endsWith(`/${table}`))) return new Response(JSON.stringify({ message: 'Injected fixture failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
      if (url.pathname.endsWith('/token')) {
        if (options.failLogin) {
          status = 400; data = { code: 'invalid_credentials', msg: 'Raw backend detail must not display' };
        } else {
          const expires = Math.floor(Date.now() / 1000) + 3600;
          const part = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
          data = { access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: account.id, exp: expires })}.fictional_signature`,
            token_type: 'bearer', expires_in: 3600, expires_at: expires, refresh_token: 'fictional-refresh-token', user: account };
        }
      } else if (url.pathname.endsWith('/user')) data = account;
      else if (url.pathname.endsWith('/signup') || url.pathname.endsWith('/recover')) {
        const body = JSON.parse(String(init?.body ?? '{}'));
        state.pkceMethods.push(body.code_challenge_method ?? 'missing');
        data = url.pathname.endsWith('/signup') ? { user, session: null } : {};
      }
      else if (url.pathname.endsWith('/logout')) status = 204;
      else if (url.pathname.endsWith('/owner_notices') || url.pathname.endsWith('/rpc/mark_owner_notice_read') || url.pathname.endsWith('/rpc/my_staff_academy') || (url.pathname.endsWith('/academies') && sessionStorage.getItem('__staff_role'))) {
        // Owner notices (D-K5-ALERT part 2) and a staff-role sign-in. Seed with sessionStorage '__owner_notices' = { rows, failLoad } and '__staff_role' = 'admin' | 'coach'.
        // Defaults: no notices, owner sign-in. Reads return the rows even to staff, so specs prove the app's own owner-only gate; marking as staff is refused with 42501.
        const on = JSON.parse(sessionStorage.getItem('__owner_notices') ?? 'null') ?? { rows: [], failLoad: false, marks: [] }; const staff = sessionStorage.getItem('__staff_role');
        if (url.pathname.endsWith('/academies')) data = [];
        else if (url.pathname.endsWith('/rpc/my_staff_academy')) data = staff ? [{ id: 'academy-test', name: 'Fictional Test Academy', timezone: 'Asia/Kolkata', currency: 'INR', role: staff }] : [];
        else if (url.pathname.endsWith('/owner_notices')) { on.reads = (on.reads ?? 0) + 1; sessionStorage.setItem('__owner_notices', JSON.stringify(on)); if (on.failLoad) { status = 500; data = { message: 'Injected fixture failure' }; } else data = on.rows.filter((r: { read_at: string | null }) => !r.read_at); }
        else { const r = on.rows.find((x: { id: string }) => x.id === payload.target_notice); on.marks = [...(on.marks ?? []), payload.target_notice];
          if (staff || !r) { status = 403; data = { code: '42501', message: 'not yours' }; } else { data = !r.read_at; r.read_at = r.read_at ?? new Date().toISOString(); }
          sessionStorage.setItem('__owner_notices', JSON.stringify(on)); }
      }
      else if (url.pathname.endsWith('/academies')) {
        status = options.failAcademy ? 500 : 200;
        data = options.failAcademy ? { message: 'private schema failure' } : state.academy
          ? [{ id: 'academy-test', name: 'Fictional Test Academy', timezone: 'Asia/Kolkata', currency: 'INR' }] : [];
      } else if (url.pathname.endsWith('/rpc/coach_onboarding_get') || url.pathname.endsWith('/rpc/coach_onboarding_set')) {
        // ONB W3b: the server onboarding step. An academy that already exists in a fixture is an onboarded coach ('done') unless the spec passes
        // onboardingStep (null or 'launchpad' = still at Step 3: Home stays closed until a class or student exists). Kept in sessionStorage so a reload keeps it.
        const key = '__onboarding_step'; const stored = sessionStorage.getItem(key);
        const current = stored !== null ? JSON.parse(stored) : ('onboardingStep' in options ? options.onboardingStep : (options.academy ? 'done' : null));
        if (url.pathname.endsWith('/rpc/coach_onboarding_get')) data = current;
        else { const next = current === 'done' ? 'done' : payload.p_step; sessionStorage.setItem(key, JSON.stringify(next)); data = next; }
      } else if (url.pathname.endsWith('/rpc/assistant_my_access')) {
        data = null; // G7: this fixture user is not an assistant
      } else if (url.pathname.endsWith('/rpc/create_academy')) {
        if (state.failCreate) { status = 500; data = { message: 'Internal private database text' }; }
        else { state.academy = true; data = { id: 'academy-test' }; }
      } else if (/\/rpc\/save_coach_profile(_extras)?$/.test(url.pathname)) {
        data = null; // FB16 S3: lean profile saved
      } else if ((url.pathname.endsWith('/rpc/save_student') || url.pathname.endsWith('/rpc/save_student_profile'))) {
        if (state.failStudent) { status = 500; data = { message: 'Fictional private server error' }; }
        else {
          const student = { id: payload.target_student, name: payload.student_name, age_years: payload.age_years, archived_at: null, proficiency_level: payload.student_level ?? 'unassessed' };
          const index = state.roster.students.findIndex(s => s.id === student.id);
          if (index < 0) state.roster.students.push(student); else state.roster.students[index] = student;
          state.roster.contacts = state.roster.contacts.filter(c => c.student_id !== student.id);
          if (payload.guardian_name) state.roster.contacts.push({ student_id: student.id, name: payload.guardian_name, email: payload.guardian_email || null, phone: payload.guardian_phone || null });
          for (const batch of payload.batch_ids) if (!state.roster.enrolments.some(e => e.student_id === student.id && e.batch_id === batch))
            state.roster.enrolments.push({ id: crypto.randomUUID(), student_id: student.id, batch_id: batch, starts_on: '2026-11-12', ends_on: null });
          persistRoster(); data = student.id;
          if (state.loseStudentResponse) { state.loseStudentResponse = false; throw new TypeError('Simulated response lost after commit'); }
        }
      } else if (url.pathname.endsWith('/rpc/add_batch_students')) {
        for(const id of payload.student_ids) if(!state.roster.enrolments.some(e=>e.batch_id===payload.target_batch&&e.student_id===id)) state.roster.enrolments.push({id:crypto.randomUUID(),student_id:id,batch_id:payload.target_batch,starts_on:today,ends_on:null});
        persistRoster();data=payload.student_ids.length;
      } else if (url.pathname.endsWith('/rpc/archive_student')) {
        if (state.failArchive) return new Response(JSON.stringify({ message: 'Fictional private archive failure' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
        const student = state.roster.students.find(s => s.id === payload.target_student);
        if (student) student.archived_at = new Date().toISOString();
        persistRoster(); data = true;
      } else if (/\/rpc\/(restore_student|archive_batch|restore_batch|end_enrolment|cancel_class|set_class_instructor)$/.test(url.pathname)) {
        const name = url.pathname.split('/').pop()!; const fail = ((window as unknown as { __failRpc?: string[] }).__failRpc ?? []).includes(name) || (name === 'cancel_class' && !!state.failClass);
        const norm = (v: string) => v.trim().replace(/\s+/g, ' ').toLowerCase(); const respond = (code: string, message: string) => { status = 400; data = { code, message }; };
        if (fail) { status = 500; data = { message: 'Fictional private failure' }; }
        else if (name === 'restore_student') { const st = state.roster.students.find(x => x.id === payload.target_student); if (!st) respond('42501', 'Student unavailable'); else { st.archived_at = null; persistRoster(); data = 0; } }
        else if (name === 'archive_batch') {
          const b = state.roster.batches.find(x => x.id === payload.target_batch);
          if (!b) respond('42501', 'Batch unavailable');
          else if (state.classes.some(c => c.batch_id === b.id && c.status === 'scheduled' && Date.parse(c.starts_at) > Date.now())) respond('22023', 'Upcoming classes');
          else { b.archived_at = new Date().toISOString(); persistRoster(); data = true; }
        } else if (name === 'restore_batch') {
          const b = state.roster.batches.find(x => x.id === payload.target_batch);
          if (!b) respond('42501', 'Batch unavailable');
          else if (state.roster.batches.some(x => x.id !== b.id && !x.archived_at && norm(x.name) === norm(b.name))) respond('23505', 'Same name');
          else { b.archived_at = null; persistRoster(); data = true; }
        } else if (name === 'end_enrolment') {
          const e = state.roster.enrolments.find(x => x.student_id === payload.target_student && x.batch_id === payload.target_batch);
          const late = Object.entries(state.attendance).some(([sid, marks]) => payload.end_date && marks[payload.target_student] && state.classes.find(c => c.id === sid)?.batch_id === payload.target_batch && state.classes.find(c => c.id === sid)!.starts_at.slice(0, 10) > payload.end_date);
          if (!e) respond('22023', 'Not in batch'); else if (payload.end_date && payload.end_date < e.starts_on) respond('22023', 'Before start'); else if (late) respond('22023', 'Attendance after that date');
          else { e.ends_on = payload.end_date; persistRoster(); data = true; }
        } else if (name === 'cancel_class') {
          const c = state.classes.find(x => x.id === payload.target_session); const why = String(payload.reason ?? '').trim();
          if (!c) respond('42501', 'Class unavailable'); else if (c.status === 'cancelled') respond('22023', 'Already cancelled'); else if (why.length < 3 || why.length > 300) respond('22023', 'Reason');
          else { c.status = 'cancelled'; Object.assign(c, { cancel_reason: why, notice_state: 'not_sent' }); persistClasses(); data = true; }
        } else if (name === 'set_class_instructor') {
          const c = state.classes.find(x => x.id === payload.target_session);
          if (!c) respond('42501', 'Class unavailable'); else { (c as unknown as { instructor: string | null }).instructor = String(payload.instructor_name ?? '').trim() || null; persistClasses(); data = true; }
        }
      } else if (url.pathname.endsWith('/rpc/cancel_classes_for_day')) {
        // Mirrors supabase/candidates/202612051820_cancel_day_notice_state.sql: every class still left on the day, all or nothing, neutral reason, notice not yet sent.
        const failing = (window as unknown as { __failRpc?: string[] }).__failRpc ?? [], fail = failing.includes('cancel_classes_for_day') || failing.includes('cancel_class') || !!state.failClass; // a failing class cancel fails the day cancel too
        const dayOf = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
        if (fail) { status = 500; data = { message: 'Fictional private failure' }; }
        else {
          const left = state.classes.filter(c => c.status === 'scheduled' && c.attendance_revision === 0 && Date.parse(c.ends_at) > Date.now() && dayOf(c.starts_at) === payload.day && !Object.keys(state.attendance[c.id] ?? {}).length);
          for (const c of left) Object.assign(c, { status: 'cancelled', cancel_reason: 'Coach unavailable', notice_state: 'not_sent' });
          persistClasses(); data = left.length;
        }
      } else if (url.pathname.endsWith('/rpc/apply_due_fee_plans')) { data = 0; // no planned fee waits
      } else if (url.pathname.endsWith('/rpc/mark_class_notice_sent')) {
        const c = state.classes.find(x => x.id === payload.target_session) as (ClassSession & { notice_state?: string }) | undefined;
        if (c?.notice_state === 'not_sent') { c.notice_state = 'sent'; persistClasses(); data = true; } else data = false;
      } else if (url.pathname.endsWith('/rpc/tell_class_families')) {
        // As the database does it: the message and the mark "told" in one step, for the class as the coach sees it; the same key once only.
        const f = ((window as unknown as { __announceFixture?: { posts: string[]; fails: number; keys?: string[] } }).__announceFixture ??= { posts: [], fails: 0 }), keys = (f.keys ??= []);
        const c = state.classes.find(x => x.id === payload.target_session) as (ClassSession & { notice_state?: string }) | undefined;
        if (f.fails > 0) { f.fails--; status = 500; data = { message: 'Fictional failure' }; }
        else if (!c || c.status !== payload.became || Date.parse(c.starts_at) !== Date.parse(payload.begins)) { status = 500; data = { code: 'P0409', message: 'This class changed meanwhile' }; }
        else { const dup = keys.includes(payload.key_in), connected = (window as unknown as { __connected?: number }).__connected ?? 1; if (!dup) { keys.push(payload.key_in); f.posts.push(payload.message); } if (connected) { c.notice_state = 'sent'; persistClasses(); } data = [{ announcement_id: 'a1', duplicate: dup, recipients: connected, told: connected > 0 }]; }
      } else if (url.pathname.endsWith('/rpc/send_batch_announcement')) {
        const f = ((window as unknown as { __announceFixture?: { posts: string[]; fails: number; keys?: string[] } }).__announceFixture ??= { posts: [], fails: 0 });
        const keys = (f.keys ??= []);
        if (f.fails > 0) { f.fails--; status = 500; data = { message: 'Fictional failure' }; }
        else { const dup = keys.includes(payload.key_in); if (!dup) { keys.push(payload.key_in); f.posts.push(payload.message); } data = [{ announcement_id: 'a1', duplicate: dup, recipients: (window as unknown as { __connected?: number }).__connected ?? 1 }]; }
      } else if (url.pathname.endsWith('/rpc/post_batch_announcement')) {
        const f = ((window as unknown as { __announceFixture?: { posts: string[]; fails: number } }).__announceFixture ??= { posts: [], fails: 0 });
        if (f.fails > 0) { f.fails--; status = 500; data = { message: 'Fictional failure' }; } else { f.posts.push(payload.message); data = 'a1'; }
      } else if (url.pathname.endsWith('/rpc/publish_teaching_path')) {
        const f = ((window as unknown as { __pathFixture?: { published: unknown[]; fails: number } }).__pathFixture ??= { published: [], fails: 0 });
        if (f.fails > 0) { f.fails--; status = 500; data = { message: 'Fictional failure' }; } else { f.published.push(payload); data = f.published.length; }
      } else if (url.pathname.endsWith('/rpc/create_workshop') || url.pathname.endsWith('/workshops') || url.pathname.endsWith('/workshop_enrolments')) {
        // V7 S-42: camps and workshops (candidate 202612051600). create_workshop stores one; the tables read back what was stored.
        const f = ((window as unknown as { __workshopFixture?: { rows: Record<string, unknown>[] } }).__workshopFixture ??= { rows: [] });
        if (url.pathname.endsWith('/rpc/create_workshop')) {
          if (!f.rows.some(r => r.id === payload.workshop_id)) f.rows.push({ id: payload.workshop_id, title: payload.title_in, starts_on: payload.starts_on_in, ends_on: payload.ends_on_in, capacity: payload.capacity_in, fee_paise: payload.fee_paise_in, kit_fee_paise: payload.kit_fee_paise_in, status: 'open' });
          data = payload.workshop_id;
        } else data = url.pathname.endsWith('/workshops') ? f.rows : [];
      } else if (url.pathname.endsWith('/rpc/approve_child_card') || url.pathname.endsWith('/rpc/withdraw_child_card')) {
        // V7 S-27 T9: server copy of the child card (public.child_cards). Approve stores it approved; withdraw marks it withdrawn.
        const f = ((window as unknown as { __cardFixture?: { cards: Record<string, { status: string; signature?: string }> } }).__cardFixture ??= { cards: {} });
        const k = `${payload.target_student}:${payload.card_month}`;
        if (url.pathname.endsWith('/rpc/approve_child_card')) { f.cards[k] = { status: 'approved', signature: payload.card_signature }; data = 'card-' + k; }
        else { if (f.cards[k]) f.cards[k].status = 'withdrawn'; data = null; status = 204; }
      } else if (url.pathname.endsWith('/child_cards')) {
        // V7 S-27 v4 `cards` list (P98): the owner reads this month's server cards (same fixture as approve/withdraw above).
        const f = ((window as unknown as { __cardFixture?: { cards: Record<string, { status: string }> } }).__cardFixture ??= { cards: {} });
        const month = url.searchParams.get('month')?.replace(/^eq\./, '');
        data = Object.entries(f.cards).filter(([k]) => !month || k.endsWith(`:${month}`)).map(([k, v]) => ({ student_id: k.split(':')[0], status: v.status }));
      } else if (url.pathname.endsWith('/rpc/get_coach_teaching_path')) {
        const f = (window as unknown as { __pathFixture?: { published: { new_stages: unknown }[] } }).__pathFixture; const last = f?.published[f.published.length - 1];
        data = last ? [{ version: f!.published.length, stages: last.new_stages, approved_at: '2026-11-30T10:00:00Z' }] : [];
      } else if (url.pathname.endsWith('/notify-batch') || url.pathname.endsWith('/rpc/save_push_subscription') || url.pathname.endsWith('/rpc/remove_push_subscription')) {
        const f = ((window as unknown as { __pushFixture?: { calls: unknown[]; subs: string[] } }).__pushFixture ??= { calls: [], subs: [] });
        if (url.pathname.endsWith('/notify-batch')) { f.calls.push(payload); data = payload.action === 'key' ? { publicKey: 'BEKNN0zoffLW3RgCg7uggfl5VTbzYlqAw3Mco_rjkyrLpBlQTiIRfsGu2o-UlS4Tje-vwSs6gAx6f7n_ZcqzybQ' } : { sent: 0, failed: 0 }; }
        else if (url.pathname.endsWith('/rpc/save_push_subscription')) { f.subs.push(payload.push_endpoint); data = null; status = 204; }
        else { f.subs = f.subs.filter(s => s !== payload.push_endpoint); data = null; status = 204; }
      } else if (url.pathname.endsWith('/rpc/get_coach_parent_requests')) { data = []; } else if (url.pathname.endsWith('/rpc/save_class_session')) {
        const index = state.classes.findIndex(c => c.id === payload.target_session);
        if (state.failClass) { status = 500; data = { message: 'Private class backend failure' }; }
        else if (payload.class_status === 'cancelled' && (index < 0 || state.classes[index].status !== 'cancelled')) { status = 400; data = { code: '22023', message: 'Cancel a class with a reason' }; }
        else if (index >= 0 && state.classes[index].attendance_revision > 0 && (state.classes[index].starts_at !== payload.begins_at || state.classes[index].ends_at !== payload.finishes_at || state.classes[index].batch_id !== payload.target_batch)) {
          status = 400; data = { code: '22023', message: 'Attendance protects class timing' };
        } else {
          const was = state.classes[index] as { status?: string; notice_state?: string; cancel_told?: boolean } | undefined, owed = was?.status === 'cancelled' && payload.class_status === 'scheduled' && (was.notice_state === 'sent' || !!was.cancel_told); // P306: as class_notice_reset (202612251600) does it
          const value = { ...(owed ? { notice_state: 'not_sent' as const, cancel_told: true } : {}), id: payload.target_session, batch_id: payload.target_batch, starts_at: payload.begins_at, ends_at: payload.finishes_at, room: payload.class_room, status: payload.class_status, attendance_revision: index < 0 ? 0 : state.classes[index].attendance_revision, instructor: index < 0 ? null : (state.classes[index] as { instructor?: string | null }).instructor ?? null, cancel_reason: payload.class_status === 'cancelled' && index >= 0 ? (state.classes[index] as { cancel_reason?: string | null }).cancel_reason ?? null : null };
          if (index < 0) state.classes.push(value); else state.classes[index] = value;
          persistClasses(); data = value.id;
        }
      } else if (url.pathname.endsWith('/rpc/save_class_attendance_checked')) {
        while (state.holdAttendance) await new Promise(resolve => setTimeout(resolve, 20));
        const session = state.classes.find(c => c.id === payload.target_session);
        if (state.failAttendance) { status = 500; data = { message: 'Private attendance backend failure' }; }
        else if (!session || session.status === 'cancelled') { status = 400; data = { code: '22023', message: 'Unavailable class' }; }
        else if ([session.batch_id, new Date(session.starts_at).toISOString(), new Date(session.ends_at).toISOString(), session.status].join('|') !== payload.expected_context || session.attendance_revision !== payload.expected_revision) { status = 400; data = { code: '40001', message: 'Changed attendance' }; }
        else if ((payload.marks as { student_id: string; status: string }[]).some(m => state.attendance[session.id]?.[m.student_id] && state.attendance[session.id][m.student_id] !== m.status)) { status = 400; data = { code: '22023', message: 'Use a correction with a reason' }; }
        else if (payload.marks.length !== state.roster.students.filter(student => !student.archived_at && state.roster.enrolments.some(e => e.student_id === student.id && e.batch_id === session.batch_id)).length) { status = 400; data = { code: '40001', message: 'Changed roster' }; }
        else {
          for (const m of payload.marks as { student_id: string; status: string }[]) {
            const before = state.attendance[session.id]?.[m.student_id]; const history = fixtureHistory(); const mine = history.filter(h => h.session_id === session.id && h.student_id === m.student_id);
            if (before !== m.status) history.push({ session_id: session.id, student_id: m.student_id, version: mine.length + 1, previous_status: before ?? null, new_status: m.status, reason: null, changed_at: new Date().toISOString() });
          }
          state.attendance[session.id] = Object.fromEntries(payload.marks.map((m: { student_id: string; status: string }) => [m.student_id, m.status]));
          session.attendance_revision++; data = session.attendance_revision; persistClasses();
          if (state.loseAttendanceResponse) { state.loseAttendanceResponse = false; throw new TypeError('Simulated lost response after attendance commit'); }
        }
      } else if (url.pathname.endsWith('/rpc/correct_class_attendance')) {
        const session = state.classes.find(c => c.id === payload.target_session); const reason = String(payload.change_reason ?? '').trim();
        const changes = payload.changes as { student_id: string; status: string }[];
        if ((window as unknown as { __failCorrection?: boolean }).__failCorrection) { status = 500; data = { message: 'Private correction failure' }; }
        else if (!session || session.status === 'cancelled') { status = 400; data = { code: '22023', message: 'Unavailable class' }; }
        else if (session.attendance_revision !== payload.expected_revision) { status = 400; data = { code: '40001', message: 'Changed attendance' }; }
        else if (reason.length < 3 || reason.length > 300 || !changes.length || changes.some(c => !state.attendance[session.id]?.[c.student_id] || state.attendance[session.id][c.student_id] === c.status)) { status = 400; data = { code: '22023', message: 'Check the correction' }; }
        else {
          for (const c of changes) {
            const history = fixtureHistory(); const mine = history.filter(h => h.session_id === session.id && h.student_id === c.student_id);
            history.push({ session_id: session.id, student_id: c.student_id, version: mine.length + 1, previous_status: state.attendance[session.id][c.student_id], new_status: c.status, reason, changed_at: new Date().toISOString() });
            state.attendance[session.id][c.student_id] = c.status as never;
          }
          session.attendance_revision++; data = session.attendance_revision; persistClasses();
        }
      } else if (url.pathname.endsWith('/attendance_history')) {
        const sid = (url.searchParams.get('session_id') ?? '').replace(/^eq\./, ''); data = fixtureHistory().filter(h => h.session_id === sid);
      } else if (url.pathname.endsWith('/rpc/save_observation')) {
        while (state.holdObservation) await new Promise(resolve => setTimeout(resolve, 20));
        const existing = state.observations.find(row => row.id === payload.target_observation);
        if (state.failObservation) { status = 500; data = { message: 'Private note backend failure' }; }
        else {
          const same = existing && existing.note === payload.note_text && existing.status === payload.desired_status
            && existing.batch_id === payload.target_batch && existing.session_id === payload.target_session
            && existing.audience === payload.audience_kind && [...state.observationRecipients[existing.id]].sort().join(',') === [...payload.recipient_ids].sort().join(',');
          if (existing && !same && existing.revision !== payload.expected_revision) { status = 400; data = { code: '40001', message: 'Changed note' }; }
          else {
            const now = new Date().toISOString();
            const value = same ? existing! : { id: payload.target_observation, academy_id: payload.target_academy,
              batch_id: payload.target_batch, session_id: payload.target_session, note: payload.note_text,
              status: payload.desired_status, audience: payload.audience_kind, author_id: user.id,
              revision: (existing?.revision ?? 0) + 1, created_at: existing?.created_at ?? now,
              updated_at: now, recorded_at: existing?.recorded_at ?? (payload.desired_status === 'recorded' ? now : null) };
            if (!same) {
              state.observations = state.observations.filter(row => row.id !== value.id).concat(value);
              state.observationRecipients[value.id] = payload.recipient_ids;
              state.observationVersions[value.id] = [{ revision: value.revision, note: value.note, status: value.status, saved_at: now }, ...(state.observationVersions[value.id] ?? [])];
              sessionStorage.setItem('__fictional_observations', JSON.stringify({ observations: state.observations, recipients: state.observationRecipients, versions: state.observationVersions }));
            }
            data = value;
            if (state.loseObservationResponse) { state.loseObservationResponse = false; throw new TypeError('Simulated lost note response after commit'); }
          }
        }
      } else if (url.pathname.endsWith('/observations')) {
        if (options.missingObservationMigration) { status = 400; data = { code: '42703', message: 'Missing note column' }; }
        else {
          const rawId = url.searchParams.get('id') ?? '';
          const inIds = rawId.startsWith('in.(') ? rawId.slice(4, -1).split(',').map(x => x.replace(/"/g, '')) : null;
          const id = inIds ? undefined : rawId.replace(/^eq\./, '') || undefined;
          const statusFilter = url.searchParams.get('status')?.replace(/^eq\./, '');
          const recordedAtGte = url.searchParams.get('recorded_at')?.replace(/^gte\./, '');
          let rows = state.observations.filter(row => !id || row.id === id);
          if (statusFilter) rows = rows.filter(row => row.status === statusFilter);
          if (recordedAtGte) rows = rows.filter(row => row.recorded_at && row.recorded_at >= recordedAtGte);
          rows = rows.sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
          const cursor = url.searchParams.get('or')?.match(/created_at\.eq\.([^,]+),id\.lt\.([0-9a-f-]+)/);
          if (cursor) rows = rows.filter(row => row.created_at < cursor[1] || (row.created_at === cursor[1] && row.id < cursor[2]));
          const offset = Number(url.searchParams.get('offset') ?? 0); data = id ? rows[0] ?? null : rows.slice(offset, offset + Number(url.searchParams.get('limit') ?? 30));
        }
      } else if (url.pathname.endsWith('/observation_recipients')) {
        const raw = url.searchParams.get('observation_id');
        const inParam = raw?.startsWith('in.') ? raw.slice(3) : null;
        if (inParam) {
          const ids = inParam.replace(/[()]/g, '').split(',');
          const all = Object.entries(state.observationRecipients).filter(([key]) => ids.includes(key)).flatMap(([observation_id, studentIds]) => studentIds.map(student_id => ({ observation_id, student_id })));
          const limit = url.searchParams.get('limit'); data = limit ? all.slice(Number(url.searchParams.get('offset') ?? 0), Number(url.searchParams.get('offset') ?? 0) + Number(limit)) : all;
        } else {
          const id = raw?.replace(/^eq\./, '');
          data = Object.entries(state.observationRecipients).filter(([key]) => !id || key === id).flatMap(([observation_id, ids]) => ids.map(student_id => ({ observation_id, student_id })));
        }
      } else if (url.pathname.endsWith('/fee_invoice_balances')) {
        data = (window as unknown as { __coachInvoices?: unknown[] }).__coachInvoices ?? [];
      } else if (url.pathname.endsWith('/rpc/student_safety_flags')) {
        data = []; // Track E: list indicator; nobody flagged in unrelated specs
      } else if (url.pathname.endsWith('/rpc/get_student_safety_card')) {
        data = null; // Track E: no saved card
      } else if (url.pathname.endsWith('/student_safety_notes') ||url.pathname.endsWith('/rpc/save_student_safety_note')) {
        const fx = (window as unknown as { __safetyFixture?: { note: string; saves: string[]; failLoad?: boolean; failSave?: boolean } }).__safetyFixture ?? { note: '', saves: [] };
        if (url.pathname.endsWith('/student_safety_notes')) { if (fx.failLoad) { status = 500; data = { code: '500' }; } else data = fx.note ? [{ student_id: '00000000-0000-0000-0000-000000000021', note: fx.note }] : []; }
        else if (fx.failSave) { status = 500; data = { code: '500' }; }
        else { fx.note = String(payload.note_text ?? '').trim(); fx.saves.push(fx.note); sessionStorage.setItem('__sn', JSON.stringify(fx)); data = null; status = 204; }
      } else if (url.pathname.endsWith('/batch_venue_notes') || url.pathname.endsWith('/class_reschedules') || url.pathname.endsWith('/makeup_offers') || url.pathname.endsWith('/family_messages') || url.pathname.endsWith('/family_thread_states') || url.pathname.endsWith('/coach_followups') || url.pathname.endsWith('/account_requests') || url.pathname.endsWith('/support_cases') || url.pathname.endsWith('/academy_holidays') || url.pathname.endsWith('/visitor_requests') || url.pathname.endsWith('/account_closure_requests') || url.pathname.endsWith('/parent_coach_links')) {
        data = []; // G3/G4 tables: empty in the fixture backend
      } else if (url.pathname.endsWith('/trial_requests') || url.pathname.endsWith('/rpc/log_trial_request') || url.pathname.endsWith('/rpc/decide_trial_request') || url.pathname.endsWith('/rpc/propose_trial_time')) {
        const f = ((window as unknown as { __trialFixture?: { rows: any[]; fails: number; failLoad?: boolean } }).__trialFixture ??= { rows: [], fails: 0 });
        if (url.pathname.endsWith('/trial_requests')) { if (f.failLoad) { status = 500; data = { message: 'Fictional failure' }; } else { const st = url.searchParams.get('status')?.match(/^in\.\((.*)\)$/)?.[1].split(','); data = f.rows.filter(r => !st || st.includes(r.status)).map(r => ({ ...r })); } }
        else if (f.fails > 0) { f.fails--; status = 500; data = { message: 'Fictional failure' }; }
        else if (url.pathname.endsWith('/rpc/log_trial_request')) { const id = 't' + (f.rows.length + 1); f.rows.push({ id, batch_id: payload.target_batch, child_name: payload.name_in, guardian_phone: payload.phone_in || null, note: payload.note_in || null, status: 'requested', decision_note: null, created_at: new Date(Date.now() + f.rows.length * 1000).toISOString() }); data = id; }
        else if (url.pathname.endsWith('/rpc/propose_trial_time')) { const r = f.rows.find(x => x.id === payload.target_request); if (!r || ['declined', 'enrolled', 'expired', 'cancelled'].includes(r.status)) { status = 400; data = { message: 'Request is closed' }; } else { r.proposed_time = String(payload.proposal_in); if (r.status === 'requested') r.status = 'proposed'; data = r.proposed_time; } }
        else { const r = f.rows.find(x => x.id === payload.target_request); if (r && payload.decision === 'accepted' && !r.proposed_time) { status = 400; data = { message: 'Propose a time first' }; } else if (!r || ['declined', 'enrolled', 'expired', 'cancelled'].includes(r.status) || (r.status === 'accepted' && !['declined', 'cancelled'].includes(payload.decision))) { status = 400; data = { message: 'Already decided' }; } else { r.status = payload.decision; r.decision_note = payload.note_in || null; data = payload.decision; } }
      } else if (url.pathname.endsWith('/parent_signals')) {
        data = (window as unknown as { __coachSignals?: unknown[] }).__coachSignals ?? [];
      } else if (url.pathname.endsWith('/observation_versions')) {
        const id = url.searchParams.get('observation_id')?.replace(/^eq\./, '') ?? '';
        data = (state.observationVersions[id] ?? []).slice(0,5);
      } else if (url.pathname.endsWith('/coach_private_lessons')) {
        // S-16 own slots (candidate 202612051870): with readyClass, one private lesson overlaps the 16:00-17:00 IST class at another place and one ends 20 minutes before it at a third place.
        // POST adds a slot (S-16 B5 "Add to My Week"); kept in sessionStorage so a reload still shows it.
        type Lesson = { id: string; lesson_date: string; start_time: string; end_time: string; place: string };
        const saved = JSON.parse(sessionStorage.getItem('__fictional_lessons') ?? 'null') as Lesson[] | null;
        const lessons: Lesson[] = saved ?? (options.readyClass ? [{ id: '00000000-0000-0000-0000-000000000061', lesson_date: today, start_time: '16:30:00', end_time: '17:30:00', place: 'Fictional Lake Park' },
          { id: '00000000-0000-0000-0000-000000000062', lesson_date: today, start_time: '15:00:00', end_time: '15:40:00', place: 'Fictional Hill School' }] : []);
        if (method === 'POST') {
          const row = { id: crypto.randomUUID(), lesson_date: String(payload.lesson_date), start_time: `${payload.start_time}:00`, end_time: `${payload.end_time}:00`, place: String(payload.place) };
          lessons.push(row); sessionStorage.setItem('__fictional_lessons', JSON.stringify(lessons)); status = 201; data = row;
        } else {
          const gte = url.searchParams.getAll('lesson_date').find(t => t.startsWith('gte.'))?.slice(4), lte = url.searchParams.getAll('lesson_date').find(t => t.startsWith('lte.'))?.slice(4);
          data = lessons.filter(l => (!gte || l.lesson_date >= gte) && (!lte || l.lesson_date <= lte));
        }
      } else if (url.pathname.endsWith('/class_sessions')) {
        if (options.missingClassMigration) { status = 400; data = { code: '42703', message: 'Missing class column' }; }
        else {
          const rawId = url.searchParams.get('id') ?? '';
          const inIds = rawId.startsWith('in.(') ? rawId.slice(4, -1).split(',').map(x => x.replace(/"/g, '')) : null;
          const id = inIds ? undefined : rawId.replace(/^eq\./, '') || undefined;
          const times = url.searchParams.getAll('starts_at');
          const from = times.find(t => t.startsWith('gte.'))?.slice(4);
          const until = times.find(t => t.startsWith('lt.'))?.slice(3);
          const upTo = times.find(t => t.startsWith('lte.'))?.slice(4);
          const rows = state.classes.filter(c => (!id || c.id === id) && (!inIds || inIds.includes(c.id)) && (!from || Date.parse(c.starts_at) >= Date.parse(from)) && (!until || Date.parse(c.starts_at) < Date.parse(until)) && (!upTo || Date.parse(c.starts_at) <= Date.parse(upTo)));
          const offset = Number(url.searchParams.get('offset') ?? 0), limit = url.searchParams.get('limit'); // honour .range() like PostgREST (a paged read must see a short last page)
          if (id && !rows.length) { status = 406; data = { message: 'Class not found' }; } else data = id ? rows[0] : (limit === null && !offset ? rows : rows.slice(offset, limit === null ? undefined : offset + Number(limit)));
        }
      } else if (url.pathname.endsWith('/attendance')) {
        const raw = url.searchParams.get('session_id') ?? '';
        const forStudent = url.searchParams.get('student_id')?.replace(/^eq\./, '');
        const ids = !raw && forStudent ? Object.keys(state.attendance) : raw.startsWith('in.(') ? raw.slice(4, -1).split(',').map(x => x.replace(/"/g, '')) : [raw.replace(/^eq\./, '')];
        data = ids.flatMap(id => Object.entries(state.attendance[id] ?? {}).filter(([student_id]) => !forStudent || student_id === forStudent).map(([student_id, status]) => ({ session_id: id, student_id, status })));
      } else if (url.pathname.endsWith('/provider_profiles')) { data = null; // G+1 B6: persona settings read the coach's own name (loadNameContext, #477); the stub has no profile row
      } else if (url.pathname.endsWith('/students')) data = state.roster.students.slice(Number(url.searchParams.get('offset') ?? 0), Number(url.searchParams.get('offset') ?? 0) + Number(url.searchParams.get('limit') ?? 1000));
      else if (url.pathname.endsWith('/student_contacts')) {
        status = options.missingRosterMigration ? 400 : 200;
        data = options.missingRosterMigration ? { code: '42703', message: 'Fictional missing column' } : state.roster.contacts;
      } else if (url.pathname.endsWith('/enrolments')) data = state.roster.enrolments.slice(Number(url.searchParams.get('offset') ?? 0), Number(url.searchParams.get('offset') ?? 0) + Number(url.searchParams.get('limit') ?? 1000));
      else if (url.pathname.endsWith('/batches')) {
        if (method === 'POST') {
          const batch = { ...payload, archived_at: null };
          const index = state.roster.batches.findIndex(b => b.id === batch.id);
          if (index < 0) state.roster.batches.push(batch); else state.roster.batches[index] = batch;
          persistRoster();
        }
        data = state.roster.batches.slice(Number(url.searchParams.get('offset') ?? 0), Number(url.searchParams.get('offset') ?? 0) + Number(url.searchParams.get('limit') ?? 1000));
      } else if (/\/rpc\/class_(teaching|lessons)$/.test(url.pathname)) { status = 404; data = { code: 'PGRST202', message: 'Could not find the function' }; // as a database without it answers
      } else if (/\/(batch_teaching_paths|session_plans|fee_plan_versions)$/.test(url.pathname)) { data = [];
      } else { status = 400; data = { message: 'Unexpected fixture request' }; }
      return new Response(status === 204 ? null : JSON.stringify(data), { status,
        headers: { 'Content-Type': 'application/json', 'X-Supabase-Api-Version': '2024-01-01' } });
    };
  }, { user, options });
}
export async function login(page: Page) {
  await page.goto('/');
  await page.screenshot({ path: '/tmp/parentplus-login.png', fullPage: true });
  await page.getByRole('textbox', { name: 'Email address' }).fill('coach@example.test');
  await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

