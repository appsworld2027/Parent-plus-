import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { shipped } from '../library';
import { useLook } from '../ui/v6/look';
import { useStill } from '../ui/v6/still';
import { seen } from '../v6/shell/seen';
import { isUnauthorized, markThreadRead } from './inbox';
import { SignInNote } from './SignInNote';
import { nothingSaid, judge, saidOf } from '../shared/nameAnswers';
import { blockThread, newRequestKey, checkBody, checkReason, reportThread, sendMessage, stateLine, timeLabel, unblockThread, type Msg, type RpcLike, type Side } from './rules';

// One in-app thread for one connected child. Used by the coach (student profile) and the parent (Parent home). Messages are only "saved": no delivered or read claims.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
/** Messages sent and not arrived, by whom and in which conversation. They stay while the app is open, also when the coach has left meanwhile (QA-DEF-14900). */
type Kept = { body: string; error: string; doubt: Doubt | null }; /** Words that were sent, their answer lost, and the messages that were there before them. */ type Doubt = { body: string; before: Set<string> }; const kept = new Map<string, Kept[]>(), onWay = new Map<string, Promise<unknown>>(); let era = 0;
seen.onForget(() => { era++; kept.clear(); onWay.clear(); });
export type MessageThreadProps = { /** This conversation is no longer open, and the message did not arrive, or nobody knows (QA-DEF-14954). */ onLost?: (how: 'lost' | 'unknown') => void; link: string; role: Side; otherName: string; timezone: string; client?: Client | null; ended?: boolean; onSignIn?: () => void };
/** The engine: every request, check and message. Shared by this card and the V6 one (src/v6/extra/Conversation.tsx). */
export function useMessageThread({ link, role, onLost, client = supabase as unknown as Client | null }: MessageThreadProps) {
  const { t } = useLook(), [msgs, setMsgs] = useState<Msg[] | null>(null), [blockedBy, setBlockedBy] = useState<Side | null>(null), [failed, setFailed] = useState(false), [signedOut, setSignedOut] = useState(false), [text, setWords] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [asking, setAsking] = useState<'block' | 'report' | null>(null), [reason, setReason] = useState('');
  const [reported, setReported] = useState(false), [offline, setOffline] = useState(false); // S-38 v4: pill after a report; offline line after a failed action
  // Words of the message the server asks about: this screen does not hold the list of children (V6-R-27).
  const [said, setSaid] = useState(nothingSaid), about = text.trim(), names = judge(said, about, { certain: false, ask: [] }), answer = (word: string, isName: boolean) => { setError(''); setSaid(all => saidOf(all, about, { [word]: isName })); };
  /** The message that did not arrive and stands in the box: what is typed takes its place. The others stay as they are, above the box (QA-DEF-14952). */
  const boxed = useRef<Kept | null>(null), [, redraw] = useState(0), drop = useCallback((k: Kept | null) => { const at = `${role} ${link}`, rest = (kept.get(at) ?? []).filter(x => x !== k); if (rest.length) kept.set(at, rest); else kept.delete(at); if (boxed.current === k) boxed.current = null; }, [role, link]);
  const setText = useCallback((v: string) => { const k = boxed.current; if (k) { if (v.trim()) k.body = v; else drop(k); } setUndecided(false); setWords(v); }, [drop]);
  /** The message whose answer was lost: before anything else goes in its place the conversation is read, also when its words were changed (QA-DEF-14960). `undecided`: that could not be read, and the coach decides. */
  const doubt = useRef<Doubt | null>(null), [undecided, setUndecided] = useState(false);
  const own = `${role} ${link}`, still = useStill(own), lost = useRef(onLost); lost.current = onLost;
  const putBack = useCallback((k: Kept) => { boxed.current = k; doubt.current = k.doubt; setWords(k.body); setError(k.error); }, []);
  const lock = useRef(false), reportKey = useRef<string | null>(null);
  const load = useCallback(async () => {
    if (!client) { setSignedOut(true); return; }
    try {
      const [m, st] = await Promise.all([client.from('family_messages').select('id,sender,body,created_at').eq('link_id', link).order('created_at', { ascending: false }).limit(50), client.from('family_thread_states').select('blocked_by').eq('link_id', link).maybeSingle()]);
      if (isUnauthorized(m) || isUnauthorized(st)) { setSignedOut(true); return; }
      if (m.error || st.error) throw m.error ?? st.error; setSignedOut(false); setMsgs(((m.data ?? []) as Msg[]).slice().reverse()); setBlockedBy((st.data?.blocked_by ?? null) as Side | null); setFailed(false); if (((m.data ?? []) as Msg[]).some(x => x.sender !== role)) void markThreadRead(client, link);
    } catch { setFailed(true); }
  }, [client, link, role]);
  useEffect(() => { setMsgs(null); setError(''); setNotice(''); setAsking(null); setReported(false); setOffline(false); doubt.current = null; boxed.current = null; setUndecided(false); void load();
    const mine = still(), back = () => { const k = kept.get(own)?.[0]; if (k) putBack(k); };
    const way = onWay.get(own); if (way) void way.then(() => { if (mine()) { void load(); if (!typed.current.trim()) back(); else redraw(n => n + 1); } }); else back();
  }, [load, own, still, putBack]);
  const typed = useRef(''); typed.current = text;
  async function run<R extends { ok: true } | { ok: false; reason: string }>(fn: () => Promise<R>, done: string | ((r: Extract<R, { ok: true }>) => string), after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice(''); setOffline(false); const r = await fn();
    if (r.ok) { setNotice(typeof done === 'function' ? done(r as Extract<R, { ok: true }>) : done); after?.(); await load(); } else { setError(r.reason); setOffline(!(r as { unsure?: true }).unsure && typeof navigator !== 'undefined' && navigator.onLine === false); } lock.current = false; setBusy(false);
  }
  /** `anyway`: the coach has read that nobody knows about the first message. */
  const send = (anyway = false) => { const bad = checkBody(text, t); if (bad) { setError(bad); return; } if (names.next || names.stopped) { setError(t(names.stopped ? 'conversation.names-another-child' : 'names.answer-first')); return; }
    const body = text.trim(), before = doubt.current?.body === body ? doubt.current.before : new Set((msgs ?? []).map(m => m.id)), notKnown = { ok: false as const, reason: t('conversation.not-known'), unsure: true as const };
    /** Is it there? null: the conversation cannot be read. */
    const stored = async (body: string, before: Set<string>) => { try { const m = await client!.from('family_messages').select('id,sender,body,created_at').eq('link_id', link).order('created_at', { ascending: false }).limit(50); return m.error ? null : ((m.data ?? []) as Msg[]).some(x => x.sender === role && x.body === body && !before.has(x.id)); } catch { return null; } };
    const mine = still(), now = era, mineKept = boxed.current, sending = async () => {
      const first = doubt.current;
      if (first && !anyway) {
        const there = await stored(first.body, first.before), same = first.body === body; if (there === null) { if (same) return notKnown; setUndecided(true); return { ok: false as const, reason: t('conversation.first-not-known'), unsure: true as const }; }
        doubt.current = null; if (there && same) return { ok: true as const }; if (there) { void load(); return { ok: false as const, reason: t('conversation.first-arrived'), unsure: true as const }; }
      }
      const r = await sendMessage(client, link, text, t, names.ordinary);
      if (!r.ok && r.unsure) { const there = await stored(body, before); if (there) return { ok: true as const }; doubt.current = { body, before }; return there === null ? notKnown : { ok: false as const, reason: t('conversation.not-arrived'), unsure: true as const }; }
      if (!r.ok && r.ask) setSaid(all => saidOf(all, about, Object.fromEntries(r.ask!.map(w => [w, null])))); return r; };
    setUndecided(false); void run(() => {
      const way = sending().then(r => { if (now !== era) return r; if (r.ok) drop(mineKept); else { const k = mineKept ?? { body, error: '', doubt: null }; Object.assign(k, { body, error: r.reason, doubt: doubt.current }); if (!kept.get(own)?.includes(k)) kept.set(own, [...(kept.get(own) ?? []), k]); if (!mine()) lost.current?.(r.reason === notKnown.reason ? 'unknown' : 'lost'); else if (typed.current.trim() === body) boxed.current = k; } return r; });
      const earlier = onWay.get(own), done = Promise.allSettled([earlier, way]).finally(() => { if (onWay.get(own) === done) onWay.delete(own); }); onWay.set(own, done); return way; }, t('conversation.message-saved'), () => setText('')); };
  const unblock = () => { void run(() => unblockThread(client, link, t), t('conversation.now-unblocked')); };
  const block = () => { void run(() => blockThread(client, link, t), t('conversation.now-blocked'), () => setAsking(null)); };
  const changeReason = (v: string) => { setReason(v.slice(0, 300)); reportKey.current = null; };
  const report = () => { const bad = checkReason(reason, t); if (bad) { setError(bad); return; } reportKey.current ??= newRequestKey(); const key = reportKey.current; void run(() => reportThread(client, link, reason, key, t), r => t('conversation.report-received', { reference: r.reference }), () => { setAsking(null); setReason(''); reportKey.current = null; setReported(true); }); };
  const cancelReport = () => { setAsking(null); reportKey.current = null; };
  return { undecided, waiting: (kept.get(own) ?? []).filter(k => k !== boxed.current), putBack, names, answer, msgs, blockedBy, failed, signedOut, text, setText, busy, error, setError, notice, asking, setAsking, reason, reported, offline, load, send, block, unblock, report, cancelReport, changeReason };
}
export function MessageThread(props: MessageThreadProps) {
  const { undecided, waiting, putBack, names, msgs, blockedBy, failed, signedOut, text, setText, busy, error, setError, notice, asking, setAsking, reason, reported, offline, load, send, block, unblock, report, cancelReport, changeReason } = useMessageThread(props), { role, otherName, timezone, ended = false, onSignIn } = props;
  if (signedOut) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Messages with {otherName}</Text><SignInNote onSignIn={onSignIn} color={c.text} /></View>;
  if (failed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Messages with {otherName}</Text><Text accessibilityRole="alert" style={s.err}>Messages could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!msgs) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Messages with {otherName}</Text><Text style={s.small}>Loading…</Text></View>;
  const line = stateLine(blockedBy, role);
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Messages with {otherName}</Text>
    <Text style={s.small}>Saved in the app. Nothing is sent by WhatsApp or SMS. They find a new message when they open the app.</Text>
    {!msgs.length && <Text style={s.small}>No messages yet.</Text>}
    {msgs.map(x => <View key={x.id} style={s.msg}><Text style={s.bold}>{x.sender === role ? 'You' : otherName} · {timeLabel(x.created_at, timezone)}</Text><Text style={s.body}>{x.body}</Text></View>)}
    {!!line && <Text accessibilityRole="alert" style={s.err}>{line}</Text>}
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}{!!error && <Text accessibilityRole="alert" style={s.err}>{names.next ? shipped('names.looks-like', { word: names.next }) : error}</Text>}
    {offline && <Text style={s.err}>You are offline. Nothing was changed or sent.</Text>}
    {reported && <View style={s.wrap}><Text style={s.pill}>Reported · case opened</Text><Text accessibilityRole="alert" style={s.small}>Reported privately.</Text></View>}
    {ended && <Text style={s.small}>This connection has ended. Earlier messages stay readable.</Text>}
    {!blockedBy && !ended && waiting.map((k, i) => <View key={i} style={s.msg}><Text accessibilityRole="alert" style={s.err}>{k.error}</Text><Text style={s.body}>{k.body}</Text>{text.trim() ? <Text style={s.small}>{shipped('conversation.put-back-later')}</Text> : <Btn label={shipped('conversation.put-back')} soft disabled={busy} onPress={() => putBack(k)} />}</View>)}
    {!blockedBy && !ended && <View>
      <TextInput accessibilityLabel="Message" value={text} onChangeText={v => { setText(v.slice(0, 1000)); setError(''); }} placeholder="Write a message" multiline style={s.input} />
      <Btn label="Send message" disabled={busy} onPress={() => send()} />{undecided && <Btn label={shipped('conversation.send-anyway')} soft disabled={busy} onPress={() => send(true)} />}
    </View>}
    {blockedBy === role && !ended && <Btn label="Unblock conversation" soft disabled={busy} onPress={unblock} />}
    {asking === 'block' && <View><Text style={s.small}>Block this conversation? Neither of you can send messages until you unblock it. No new messages either way.</Text><Btn label="Confirm block" disabled={busy} onPress={block} /><Btn label="Cancel" soft onPress={() => setAsking(null)} /></View>}
    {asking === 'report' && <View><Text style={s.small}>Tell us what happened. The other person is not told who reported.</Text>
      <TextInput accessibilityLabel="Reason for report" value={reason} onChangeText={changeReason} placeholder="What happened?" style={s.input} />
      <Btn label="Send report" disabled={busy} onPress={report} /><Btn label="Cancel" soft onPress={cancelReport} /></View>}
    {!asking && <View style={s.wrap}>{!blockedBy && !ended && <Btn label="Block conversation" soft disabled={busy} onPress={() => setAsking('block')} />}{!reported && <Btn label="Report conversation" soft disabled={busy} onPress={() => setAsking('report')} />}</View>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', fontSize: 12 }, body: { color: c.text, marginTop: 2 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, msg: { marginTop: 8 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, pill: { color: c.text, fontWeight: '700', fontSize: 12, borderWidth: 1, borderColor: c.text, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
