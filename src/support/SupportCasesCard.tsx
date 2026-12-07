import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { diagnosticBuild } from '../version';
import { deliverFile } from '../settings/deliver';
import { CALL_NOW, NOT_EMERGENCY, SAFEGUARDING_NOTE, isAbort, alertCaseOwner, CATEGORIES, OUTCOMES, buildProblemReport, cutChars, checkProblemText, scrubProblemText, checkSummary, closeCase, openCase, sortOpen, type Category, type Outcome, type RpcLike, type SupportCase } from './rules';

// Support cases (G8). Private to the coach; a case closes only with an outcome. "Report a problem" stores nothing.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, text, onPress, disabled, soft }: { label: string; text?: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{text ?? label}</Text></Pressable>;
export function SupportCasesCard({ academy, client = supabase as unknown as Client | null, deliver = (n: string, t: string) => deliverFile(n, t, 'text/plain'), build = diagnosticBuild, names }: { academy: string; client?: Client | null; deliver?: (n: string, t: string) => Promise<boolean>; build?: string; names?: string[] }) {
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
  const report = <View style={s.sub}>
    <Text accessibilityRole="header" style={s.bold}>Report a problem</Text>
    <Text style={s.small}>Technical details only. No student names, contacts or tokens. Describe what went wrong. Do not include phone numbers, emails or keys. Nothing is stored; you choose where to share it.</Text>
    <TextInput accessibilityLabel="Problem description" value={problem} onChangeText={v => { setProblem(cutChars(v, 500)); setPErr(''); setPreview(''); setPNote(''); checked.current = false; }} placeholder="What went wrong? Do not include names or numbers." multiline style={s.input} />
    <Btn label="Prepare report" soft onPress={() => { void prepare(); }} />
    {!!preview && <><TextInput accessibilityLabel="Report preview" value={preview} editable={false} multiline style={s.input} />
      <Text style={s.small}>(Check it yourself: other personal details may remain.)</Text>{!!pNote && <Text accessibilityRole="alert" style={s.err}>{pNote}</Text>}</>}
    {!!pErr && <Text accessibilityRole="alert" style={s.err}>{pErr}</Text>}{!!pMsg && <Text accessibilityRole="alert" style={s.small}>{pMsg}</Text>}
    <Btn label="Share problem report" onPress={() => { void share(); }} />
  </View>;
  const head = <><Text accessibilityRole="header" style={s.title}>Support and safety cases</Text><Text style={s.bold}>{NOT_EMERGENCY}</Text></>;
  if (!rows && !failed) return <View style={s.card}>{head}<Text style={s.small}>Loading…</Text></View>;
  const open = sortOpen(rows ?? []), closed = (rows ?? []).filter(r => r.status === 'closed');
  return <View style={s.card}>
    {head}
    <Text style={s.small}>Private to you. A case closes only when you record an outcome.</Text>
    {!!callNow && <View accessibilityRole="alert" style={s.alertBox}><Text style={s.alertText}>{callNow}</Text>{!!retry && <Btn label="Send alert again" soft disabled={busy} onPress={() => { void alertAgain(); }} />}</View>}
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {failed ? <Text accessibilityRole="alert" style={s.err}>Cases could not be loaded. Nothing was changed.</Text> : <>
      {!open.length && <Text style={s.small}>No open cases.</Text>}
      {open.map(k => <View key={k.id} style={s.row}>
        <Text style={s.bold}>{k.urgency === 'urgent' ? 'Urgent · ' : ''}{k.category}: {k.summary}</Text>
        <View style={s.wrap}>{OUTCOMES.map(o => <Btn key={o} label={`Close ${k.summary} as ${o}`} text={o} soft disabled={busy} onPress={() => { void run(() => closeCase(client, k.id, o as Outcome), `Closed (${o}).`); }} />)}</View>
      </View>)}
      {closed.map(k => <View key={k.id} style={s.row}><Text style={s.bold}>{k.summary}</Text><Text style={s.small}>Closed: {k.outcome}</Text></View>)}
    </>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {stale && <Btn label="Try again" soft onPress={() => { void load(); }} />}
    <View style={s.wrap}>{CATEGORIES.map(x => <Btn key={x} label={`Category ${x}`} text={cat === x ? `✓ ${x}` : x} soft onPress={() => setCat(x)} />)}</View>
    <Btn label={urgent ? 'Urgency: urgent (tap for normal)' : 'Urgency: normal (tap for urgent)'} soft onPress={() => setUrgent(v => !v)} />
    <TextInput accessibilityLabel="Case summary" value={text} onChangeText={v => { setText(cutChars(v, 300)); setError(''); }} placeholder="What happened? (no phone numbers)" style={s.input} />
    <Btn label="Open a case" disabled={busy} onPress={() => { void addCase(); }} />
    <Text style={s.small}>{SAFEGUARDING_NOTE}</Text>
    {report}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, sub: { marginTop: 16 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, alertBox: { borderWidth: 2, borderColor: '#B3261E', borderRadius: 12, padding: 10, marginTop: 10 }, alertText: { color: '#B3261E', fontWeight: '700' }, row: { marginTop: 10 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
