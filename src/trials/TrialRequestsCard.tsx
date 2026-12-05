import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { whatsappLink } from '../outbound/familyWhatsapp';
import { holdLabel, sweepTrials } from './seats';
import { canAccept, canEnrol, checkProposal, checkTrialInput, decideTrial, enrolTrialChild, logSeatReply, logTrial, offerTrialSeat, proposeText, proposeTrialTime, replyText, seatOfferText, waitlistPosition, welcomeText, type Decision, type RpcLike, type TrialRow } from './rules';

// Trial requests and waitlist for one batch. Private to the coach. Accepting holds one seat for 48 hours (S-09) but never enrols anyone: the coach enrols by hand.
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
const openWa = (phone: string, text: string) => { const l = whatsappLink(phone, text); if (l) void Linking.openURL(l); };
const STATUS: Record<TrialRow['status'], string> = { requested: 'New request', waitlisted: 'Waitlisted', accepted: 'Accepted', declined: 'Declined', enrolled: 'Enrolled', expired: 'Expired' };
export function TrialRequestsCard({ academy, academyName, batch, batchName, client = supabase as unknown as (RpcLike & { from: (t: string) => any }) | null }: { academy: string; academyName: string; batch: string; batchName: string; client?: (RpcLike & { from: (t: string) => any }) | null }) {
  const [rows, setRows] = useState<TrialRow[] | null>(null), [loadFailed, setLoadFailed] = useState(false), [adding, setAdding] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [note, setNote] = useState(''), [reply, setReply] = useState(''), [timeBy, setTimeBy] = useState<Record<string, string>>({}), [guardBy, setGuardBy] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    if (!client) { setLoadFailed(true); return; }
    const base = () => client.from('trial_requests').select('id,batch_id,child_name,guardian_phone,note,status,decision_note,created_at,proposed_time,seat_offered_at,family_reply,enrolled_student_id,hold_expires_at').eq('academy_id', academy).eq('batch_id', batch);
    try {
      void sweepTrials(client, academy); // makes Expired stick in the database; the screen below already treats lapsed rows as closed
      // Open requests oldest-first (waitlist positions need the whole line); finished ones newest-first, only a few are shown.
      // DEF-A5: accepted requests still need action (family reply, enrol), so they are never cut off; only closed ones are limited.
      const [o, a, d] = await Promise.all([base().in('status', ['requested', 'waitlisted']).order('created_at', { ascending: true }).limit(1000), base().in('status', ['accepted']).order('created_at', { ascending: true }).limit(1000), base().in('status', ['declined', 'enrolled', 'expired']).order('created_at', { ascending: false }).limit(20)]);
      if (o.error || a.error || d.error) throw o.error ?? a.error ?? d.error;
      setRows([...((d.data ?? []) as TrialRow[]).slice().reverse(), ...((a.data ?? []) as TrialRow[]), ...((o.data ?? []) as TrialRow[])]); setLoadFailed(false);
    }
    catch { setLoadFailed(true); }
  }, [academy, batch, client]);
  useEffect(() => { setRows(null); setError(''); setNotice(''); setAdding(false); setReply(''); setTimeBy({}); setGuardBy({}); void load(); }, [load]);
  const lock = useRef(false); // a ref, not state: two taps before a re-render must not both run
  async function add() {
    if (busy || lock.current) return; const bad = checkTrialInput({ name, phone, note }); if (bad) { setError(bad); return; }
    lock.current = true; setBusy(true); setError(''); const r = await logTrial(client, batch, { name, phone, note });
    if (r.ok) { setName(''); setPhone(''); setNote(''); setAdding(false); setNotice('Trial request saved. Nothing is held for this child yet.'); await load(); } else setError(r.reason);
    lock.current = false; setBusy(false);
  }
  async function decide(row: TrialRow, d: Decision) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); const r = await decideTrial(client, row.id, d, reply);
    if (!r.ok) { setError(r.reason); lock.current = false; setBusy(false); return; }
    const fresh = rows!.map(x => x.id === row.id ? { ...x, status: d, decision_note: reply.trim() || null } : x); setRows(fresh);
    setNotice(`${row.child_name}: ${STATUS[d].toLowerCase()}. ${d === 'accepted' ? 'A seat is held for 48 hours and nobody is enrolled automatically.' : 'No seat is held and nobody is enrolled automatically.'}`); setReply(''); lock.current = false; setBusy(false); void load();
  }
  // G1: propose a time, seat offer, family reply, enrol. One action at a time; typed text is kept when a save fails.
  async function act(run: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError('');
    const r = await run(); if (r.ok) { setNotice(done); after?.(); await load(); } else { setError(r.reason); await load(); }
    lock.current = false; setBusy(false);
  }
  const extras = (r: TrialRow) => {
    if (r.status === 'declined' || r.status === 'enrolled' || r.status === 'expired') return null;
    const ph = r.guardian_phone; const wa = (t: string, label: string) => ph ? <Btn label={label} soft onPress={() => { openWa(ph!, t); }} /> : null;
    const time = timeBy[r.id] ?? '', guardian = guardBy[r.id] ?? '';
    return <View>
      <TextInput accessibilityLabel={`Proposed day and time for ${r.child_name}`} value={time} onChangeText={v => setTimeBy(m => ({ ...m, [r.id]: v.slice(0, 120) }))} placeholder="Proposed day and time, e.g. Saturday 4 pm" style={s.input} />
      <Btn label={`Propose a time for ${r.child_name}`} soft disabled={busy} onPress={() => { const bad = checkProposal(time); if (bad) { setError(bad); return; } void act(() => proposeTrialTime(client, r.id, time), `Time proposed for ${r.child_name}. No place is held.`, () => setTimeBy(m => ({ ...m, [r.id]: '' }))); }} />
      {!!r.proposed_time && <Text style={s.small}>Proposed: {r.proposed_time}</Text>}
      {!!r.proposed_time && wa(proposeText({ academy: academyName, batch: batchName, child: r.child_name, time: r.proposed_time }), `Send proposed time to ${r.child_name} on WhatsApp`)}
      {r.status === 'waitlisted' && !r.seat_offered_at && <Btn label={`Send seat offer to ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => offerTrialSeat(client, r.id), `Seat offer recorded for ${r.child_name}. Send the message, then log the family's reply.`); }} />}
      {r.status === 'waitlisted' && !!r.seat_offered_at && !r.family_reply && <View>
        <Text style={s.small}>Seat offered. Waiting for the family's reply.</Text>
        {wa(seatOfferText({ academy: academyName, batch: batchName, child: r.child_name }), `Send seat offer message to ${r.child_name} on WhatsApp`)}
        <Btn label={`Family said yes for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'accepted'), `${r.child_name}'s family said yes. You can enrol now.`); }} />
        <Btn label={`Family said no for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'declined'), `${r.child_name}'s family said no. The request is closed.`); }} />
      </View>}
      {r.status === 'accepted' && !r.family_reply && <View>
        <Text style={s.small}>Accepted. Waiting for the family's reply.</Text>
        <Btn label={`Family said yes for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'accepted'), `${r.child_name}'s family said yes. You can enrol now.`); }} />
        <Btn label={`Family said no for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'declined'), `${r.child_name}'s family said no. The request is closed.`); }} />
      </View>}
      {canEnrol(r) && <TextInput accessibilityLabel={`Guardian name for ${r.child_name} (optional)`} value={guardian} onChangeText={v => setGuardBy(m => ({ ...m, [r.id]: v.slice(0, 100) }))} placeholder="Guardian name (optional), saved when you enrol" style={s.input} />}
      {canEnrol(r) && <Btn label={`Enrol ${r.child_name}`} disabled={busy} onPress={() => { void act(async () => { const e = await enrolTrialChild(client, r.id, guardian); return e.ok ? { ok: true as const } : e; }, `${r.child_name} is enrolled in ${batchName}. Send the welcome message.`, () => setGuardBy(m => ({ ...m, [r.id]: '' }))); }} />}
    </View>;
  };
  const reachOut = (row: TrialRow) => { if (row.family_reply === 'declined') return null; const t = replyText({ academy: academyName, batch: batchName, child: row.child_name, decision: row.status as Decision, note: row.decision_note ?? '', position: waitlistPosition(rows ?? [], row.id) }); return row.guardian_phone ? whatsappLink(row.guardian_phone, t) : null; };
  if (loadFailed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Trial requests</Text><Text accessibilityRole="alert" style={s.err}>Trial requests could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!rows) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Trial requests</Text><Text style={s.small}>Loading…</Text></View>;
  const open = rows.filter(r => r.status === 'requested' || r.status === 'waitlisted'), accepted = rows.filter(r => r.status === 'accepted'), closed = rows.filter(r => r.status === 'declined' || r.status === 'enrolled' || r.status === 'expired').slice(-5), done = [...accepted, ...closed];
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Trial requests</Text>
    <Text style={s.small}>Private to you. Accepting a request holds one seat for 48 hours; it does not enrol anyone.</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {!rows.length && <Text style={s.small}>No trial requests yet.</Text>}
    {open.map(r => { const pos = waitlistPosition(rows, r.id); return <View key={r.id} style={s.row}>
      <Text style={s.bold}>{r.child_name} · {STATUS[r.status]}{pos ? ` (number ${pos})` : ''}</Text>
      {!!holdLabel(r, new Date()) && <Text style={s.small}>{holdLabel(r, new Date())}</Text>}
      {!!r.note && <Text style={s.small}>{r.note}</Text>}
      {canAccept(r) ? <Btn label={`Accept ${r.child_name}`} onPress={() => { void decide(r, 'accepted'); }} disabled={busy} /> : <Text style={s.small}>Propose a time before accepting.</Text>}
      {r.status === 'requested' && <Btn label={`Waitlist ${r.child_name}`} soft onPress={() => { void decide(r, 'waitlisted'); }} disabled={busy} />}
      <Btn label={`Decline ${r.child_name}`} soft onPress={() => { void decide(r, 'declined'); }} disabled={busy} />
      {extras(r)}
    </View>; })}
    {open.length > 0 && <TextInput accessibilityLabel="Message to the family (optional)" value={reply} onChangeText={v => setReply(v.slice(0, 300))} placeholder="Message to the family (optional), used with the next decision" style={s.input} />}
    {done.map(r => { const link = reachOut(r); return <View key={r.id} style={s.row}><Text style={s.bold}>{r.child_name} · {STATUS[r.status]}</Text>{!!holdLabel(r, new Date()) && <Text style={s.small}>{holdLabel(r, new Date())}</Text>}{r.status === 'expired' && <Text style={s.small}>No reply in time, so the seat went back. You can offer another time.</Text>}{extras(r)}{r.status === 'enrolled' ? (r.guardian_phone ? <Btn label={`Send welcome to ${r.child_name} on WhatsApp`} soft onPress={() => { openWa(r.guardian_phone!, welcomeText({ academy: academyName, batch: batchName, child: r.child_name })); }} /> : <Text style={s.small}>No phone number saved, so no WhatsApp message.</Text>) : r.family_reply === 'declined' ? <Text style={s.small}>The family declined the seat offer. No message needed.</Text> : link ? <Btn label={`Reply to ${r.child_name} on WhatsApp`} soft onPress={() => { void Linking.openURL(link); }} /> : <Text style={s.small}>No phone number saved, so no WhatsApp reply.</Text>}</View>; })}
    {rows.filter(r => r.status === 'waitlisted').map(r => { const link = reachOut(r); return link ? <Btn key={r.id} label={`Tell ${r.child_name}'s family their waitlist place`} soft onPress={() => { void Linking.openURL(link); }} /> : null; })}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {adding ? <View>
      <TextInput accessibilityLabel="Trial child name" value={name} onChangeText={v => { setName(v); setError(''); }} placeholder="Child's name" style={s.input} />
      <TextInput accessibilityLabel="Trial guardian phone" value={phone} onChangeText={setPhone} placeholder="Guardian phone with country code (optional)" style={s.input} />
      <TextInput accessibilityLabel="Trial note" value={note} onChangeText={setNote} placeholder="Note (optional)" style={s.input} />
      <Btn label="Save trial request" onPress={() => { void add(); }} disabled={busy} /><Btn label="Cancel" soft onPress={() => { setAdding(false); setError(''); }} disabled={busy} />
    </View> : <Btn label="Add a trial request" soft onPress={() => { setAdding(true); setNotice(''); }} />}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
