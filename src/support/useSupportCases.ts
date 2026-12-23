// The engine behind Support and safety cases, shared by the earlier card and the V6 one (src/v6/extra/Support.tsx).
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../auth/client';
import { deliverFile } from '../settings/deliver';
import { diagnosticBuild } from '../version';
import { CALL_NOW, isAbort, alertCaseOwner, buildProblemReport, cutChars, checkProblemText, scrubProblemText, checkSummary, closeCase, openCase, sortOpen, type Category, type Outcome, type RpcLike, type SupportCase } from './rules';

// Support cases (G8). Private to the coach; a case closes only with an outcome. "Report a problem" stores nothing.
type Client = RpcLike & { from: (t: string) => any };
export type SupportProps = { academy: string; client?: Client | null; deliver?: (n: string, t: string) => Promise<boolean>; build?: string; names?: string[] };
export function useSupportCases({ academy, client = supabase as unknown as Client | null, deliver = (n: string, t: string) => deliverFile(n, t, 'text/plain'), build = diagnosticBuild, names }: SupportProps) {
  const [rows, setRows] = useState<SupportCase[] | null>(null), [failed, setFailed] = useState(false), [text, setText] = useState(''), [cat, setCat] = useState<Category>('other'), [urgent, setUrgent] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [problem, setProblem] = useState(''), [pErr, setPErr] = useState(''), [pMsg, setPMsg] = useState(''), [preview, setPreview] = useState(''), [pNote, setPNote] = useState('');
  const [callNow, setCallNow] = useState(''), [retry, setRetry] = useState<{ id: string | null; reference: string | null } | null>(null);
  const lock = useRef(false), shareLock = useRef(false), hasRows = useRef(false);
  // QA-DEF-2505: each load has a generation; a superseded or unmounted load never touches the screen. An aborted request
  // (browser or client cancelled it) is retried once and is not a failure. "Try again" shows only after a real failure (stale).
  const gen = useRef(0);
  const [stale, setStale] = useState(false);
  const load = useCallback(async (): Promise<boolean> => {
    const mine = ++gen.current;
    if (!client) { setFailed(true); setStale(true); return false; }
    const read = async () => {
      const base = () => client.from('support_cases').select('id,category,urgency,summary,status,outcome,created_at').eq('academy_id', academy);
      const [o, d] = await Promise.all([base().in('status', ['open']).order('created_at', { ascending: true }).limit(100), base().in('status', ['closed']).order('closed_at', { ascending: false }).limit(5)]);
      if (o.error || d.error) throw o.error ?? d.error;
      return [...(o.data ?? []), ...(d.data ?? [])] as SupportCase[];
    };
    for (let attempt = 0; ; attempt++) {
      try {
        const next = await read();
        if (gen.current !== mine) return true; // a newer load owns the screen
        setRows(next); hasRows.current = true; setFailed(false); setStale(false); return true;
      } catch (e) {
        if (gen.current !== mine) return true;
        if (attempt === 0 && isAbort(e)) continue;
        if (!hasRows.current) setFailed(true); setStale(true); return false;
      }
    }
  }, [academy, client]);
  useEffect(() => { setRows(null); setFailed(false); setStale(false); hasRows.current = false; void load(); return () => { gen.current++; }; }, [load]);
  async function run(fn: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice(''); const r = await fn();
    if (r.ok) { after?.(); setNotice((await load()) ? done : `${done} The list could not refresh. Tap Try again below.`); } else setError(r.reason); lock.current = false; setBusy(false);
  }
  // S-44: an urgent case needs a confirmed alert; otherwise (alert failed, unknown, or the case was not saved) the coach is told to call now.
  async function addCase() {
    const bad = checkSummary(text); if (bad) { setError(bad); return; }
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice(''); setCallNow(''); setRetry(null);
    const isUrgent = urgent; const r = await openCase(client, academy, { category: cat, urgency: isUrgent ? 'urgent' : 'normal', summary: text });
    if (!r.ok) { setError(r.reason); if (isUrgent) setCallNow(`Nobody was alerted. ${CALL_NOW}`); lock.current = false; setBusy(false); return; }
    setText(''); setUrgent(false);
    let done = 'Case added.';
    if (isUrgent && r.alert === 'sent') done = r.reference ? `Case ${r.reference} opened.` : 'Case opened. The case owner was alerted.';
    else if (isUrgent) { setCallNow(`Case saved. ${r.alert === 'failed' ? 'The alert to the case owner failed.' : 'No alert was confirmed.'} ${CALL_NOW}`); setRetry({ id: r.id, reference: r.reference ?? null }); done = ''; }
    const listed = await load(); setNotice(done ? (listed ? done : `${done} The list could not refresh. Tap Try again below.`) : listed ? '' : 'The list could not refresh. Tap Try again below.');
    lock.current = false; setBusy(false);
  }
  async function alertAgain() {
    if (!retry || busy || lock.current) return; lock.current = true; setBusy(true); setError('');
    if (await alertCaseOwner(client, retry.id)) { setCallNow(''); setNotice(retry.reference ? `Case ${retry.reference} opened.` : 'Case opened. The case owner was alerted.'); setRetry(null); }
    else setError('The alert failed again. Call them now.');
    lock.current = false; setBusy(false);
  }
  async function share() {
    if (shareLock.current) return; shareLock.current = true; try { await shareInner(); } finally { shareLock.current = false; }
  }
  // Names the app knows (students and their contacts) are scrubbed too. If they cannot be read, nothing is prepared or shared (fail closed, G8 P96).
  // capped: a list hit its read limit, so some names may be missing and the coach is warned.
  const LIMITS = { students: 2000, contacts: 4000 };
  async function knownNames(): Promise<{ list: string[]; capped: boolean } | null> {
    if (names) return { list: names, capped: false }; if (!client) return null;
    try {
      const [st, ct] = await Promise.all([client.from('students').select('name').eq('academy_id', academy).limit(LIMITS.students), client.from('student_contacts').select('name').eq('academy_id', academy).limit(LIMITS.contacts)]);
      if (st.error || ct.error) return null; const a = st.data ?? [], b = ct.data ?? [];
      return { list: [...a, ...b].map((r: { name?: unknown }) => (typeof r.name === 'string' ? r.name : '')).filter(Boolean), capped: a.length >= LIMITS.students || b.length >= LIMITS.contacts };
    } catch { return null; }
  }
  const NAMES_UNREAD = 'Student names could not be checked. Tap Prepare report and check it first.';
  const typed = useRef(''); typed.current = problem;
  const checked = useRef(false); // true only for a preview built with names the app could read
  async function prepare() {
    if (shareLock.current) return; shareLock.current = true;
    try {
      const start = problem;
      if (!start.trim()) { setPErr('Describe what went wrong.'); setPMsg(''); return; }
      const known = await knownNames();
      if (typed.current !== start) return; // the text changed during the lookup: this preview would be stale
      if (!known) { setPErr(NAMES_UNREAD); setPMsg(''); setPreview(''); setPNote(''); checked.current = false; return; }
      const note = scrubProblemText(start.trim(), known.list);
      const bad = checkProblemText(note); if (bad) { setPErr(bad); setPMsg(''); setPreview(''); checked.current = false; return; }
      setPErr(''); setPMsg(''); setPreview(buildProblemReport(note, build)); checked.current = true;
      setPNote(known.capped ? 'Not every student name could be checked. Remove any names yourself.' : '');
    } finally { shareLock.current = false; }
  }
  async function shareInner() {
    // Only the confirmed preview leaves when one was prepared. Otherwise the typed text must pass the refusal check and is then
    // scrubbed of names the app knows (defence in depth, P87 review); if those names cannot be read, nothing leaves (fail closed).
    let body = preview;
    if (body && !checked.current) { setPErr(NAMES_UNREAD); setPMsg(''); return; } // defence in depth: never share an unchecked preview
    if (!body) {
      const bad = checkProblemText(problem); if (bad) { setPErr(bad); setPMsg(''); return; }
      const known = await knownNames(); if (!known) { setPErr(NAMES_UNREAD); setPMsg(''); return; }
      body = buildProblemReport(scrubProblemText(problem.trim(), known.list), build);
    }
    setPErr(''); const ok = await deliver('coach-plus-problem.txt', body); if (ok) { setPMsg('Report ready to share. Nothing was stored.'); setProblem(''); setPreview(''); setPNote(''); checked.current = false; } else setPErr('Could not open sharing. Nothing was sent.');
  }
  const open = sortOpen(rows ?? []), closed = (rows ?? []).filter(r => r.status === 'closed');
  return { loading: !rows && !failed, failed, open, closed, busy, error, notice, stale, reload: load, callNow, canAlertAgain: !!retry, alertAgain,
    cat, setCat, urgent, toggleUrgent: () => setUrgent(v => !v), text, setText: (v: string) => { setText(cutChars(v, 300)); setError(''); }, addCase,
    close: (k: SupportCase, o: Outcome) => run(() => closeCase(client, k.id, o), `Closed (${o}).`),
    problem, setProblem: (v: string) => { setProblem(cutChars(v, 500)); setPErr(''); setPreview(''); setPNote(''); checked.current = false; }, prepare, preview, pNote, pErr, pMsg, share };
}
