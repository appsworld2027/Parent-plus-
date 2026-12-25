import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { type ChildName, childNamesOf } from '../shared/childNames';
import { whatsappLink } from '../outbound/familyWhatsapp';
import { holdLabel, nextWaitlisted, sweepTrials } from './seats';
import { DECLINE_REASONS, allChildren, canAccept, canEnrol, checkProposal, checkTrialInput, decideTrial, enrolTrialChild, findLoggedTrial, isSameNameRefusal, logSeatReply, logTrial, noWhatsappReason, offerTrialSeat, proposeText, proposeTrialTime, replyText, seatOfferText, trialClassName, trialStoredPhone, trialWhatsappPhone, waitlistPosition, trialWordsProblem, welcomeText, NAMES_UNCHECKED, NOTE_LEFT_OUT, type Decision, type RpcLike, type TrialRow } from './rules';

// Trial requests and waitlist for one batch. Private to the coach. Accepting holds one seat for 48 hours (S-09) but never enrols anyone: the coach enrols by hand.
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
const openWa = (phone: string, text: string) => { const l = whatsappLink(phone, text); if (l) void Linking.openURL(l); }; // phone: already normalised by trialWhatsappPhone (QA-DEF-2409)
const STATUS: Record<TrialRow['status'], string> = { requested: 'New request', proposed: 'Proposed', waitlisted: 'Waitlisted', accepted: 'Accepted', declined: 'Declined', enrolled: 'Enrolled', expired: 'Expired', cancelled: 'Cancelled' };
const CLOSED: TrialRow['status'][] = ['declined', 'enrolled', 'expired', 'cancelled'];
const nameKey = (n: string) => n.trim().replace(/\s+/g, ' ').toLowerCase();
export function TrialRequestsCard({ academy, academyName, batch, batchName, client = supabase as unknown as (RpcLike & { from: (t: string) => any }) | null, onEnrolled }: { academy: string; academyName: string; batch: string; batchName: string; client?: (RpcLike & { from: (t: string) => any }) | null; /** QA-DEF-2412: called after a confirmed enrol so the screen can refresh its roster. */ onEnrolled?: () => void }) {
  const [rows, setRows] = useState<TrialRow[] | null>(null), [loadFailed, setLoadFailed] = useState(false), [adding, setAdding] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [note, setNote] = useState(''), [reply, setReply] = useState(''), [declineBy, setDeclineBy] = useState<Record<string, string>>({}), [timeBy, setTimeBy] = useState<Record<string, string>>({}), [guardBy, setGuardBy] = useState<Record<string, string>>({});
  // S-11: names already on the roster (never merged by name), rows the database refused as same-name, and the recorded parent confirmation per row.
  const [rosterNames, setRosterNames] = useState<Set<string>>(new Set()), [sameBy, setSameBy] = useState<Record<string, boolean>>({}), [confirmBy, setConfirmBy] = useState<Record<string, boolean>>({});
  // Every child of the academy, those who left too, kept with the academy it was read for: what the WhatsApp texts check the class name against (A8).
  const [children, setChildren] = useState<{ academy: string; names: ChildName[] } | null>(null);
  const known = children?.academy === academy ? children.names : null, familyClass = trialClassName(batchName, known);
  // The coach's own words to one family: no child of the academy, and no other family's child on this list.
  const wordsProblem = (words: string, row: TrialRow) => trialWordsProblem(words, row.child_name, known && [...known, ...(rows ?? []).filter(x => x.id !== row.id).map(x => x.child_name)]);
  const refuseWords = (words: string, row: TrialRow) => { const p = wordsProblem(words, row); return p === NAMES_UNCHECKED ? null : p; }; // saving sends nothing; what is not checked now is checked before WhatsApp opens
  const load = useCallback(async () => {
    if (!client) { setLoadFailed(true); return; }
    const base = () => client.from('trial_requests').select('id,batch_id,child_name,guardian_phone,note,status,decision_note,created_at,proposed_time,seat_offered_at,family_reply,enrolled_student_id,hold_expires_at,waitlisted_at').eq('academy_id', academy).eq('batch_id', batch);
    try {
      void allChildren(client, academy).then(all => { if (all) setRosterNames(new Set(all.filter(x => !x.archived_at).map(x => nameKey(x.name)))); setChildren(all && { academy, names: childNamesOf(all) }); }); // not known: the database still refuses a same-name enrol; the warning then comes from that refusal
      // QA-DEF-2411: let the sweep mark lapsed proposals Expired before the list is read; bounded (3 s) and failure-tolerant, so a slow or failed sweep never blocks the list.
      let timer: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([sweepTrials(client, academy).catch(() => false), new Promise(resolve => { timer = setTimeout(resolve, 3000); })]); clearTimeout(timer);
      // Open requests oldest-first (waitlist positions need the whole line); finished ones newest-first, only a few are shown.
      // DEF-A5: accepted requests still need action (family reply, enrol), so they are never cut off; only closed ones are limited.
      const [o, a, d] = await Promise.all([base().in('status', ['requested', 'proposed', 'waitlisted']).order('created_at', { ascending: true }).limit(1000), base().in('status', ['accepted']).order('created_at', { ascending: true }).limit(1000), base().in('status', CLOSED).order('created_at', { ascending: false }).limit(20)]);
      if (o.error || a.error || d.error) throw o.error ?? a.error ?? d.error;
      setRows([...((d.data ?? []) as TrialRow[]).slice().reverse(), ...((a.data ?? []) as TrialRow[]), ...((o.data ?? []) as TrialRow[])]); setLoadFailed(false);
    }
    catch { setLoadFailed(true); }
  }, [academy, batch, client]);
  useEffect(() => { setRows(null); setError(''); setNotice(''); setAdding(false); setReply(''); setDeclineBy({}); setTimeBy({}); setGuardBy({}); setSameBy({}); setConfirmBy({}); void load(); }, [load]);
  const lock = useRef(false); // a ref, not state: two taps before a re-render must not both run
  const retry = useRef<{ entry: string; since: string } | null>(null);
  async function add() {
    if (busy || lock.current) return; const bad = checkTrialInput({ name, phone, note }); if (bad) { setError(bad); return; }
    lock.current = true; setBusy(true); setError('');
    // QA-DEF-3601: after a failed save the server may still have stored the request (lost answer); a retry of the same entry first looks for it.
    const input = { name, phone, note }, sameEntry = JSON.stringify([name.trim(), trialStoredPhone(phone)]);
    const earlier = retry.current?.entry === sameEntry ? await findLoggedTrial(client, academy, batch, input, retry.current.since) : null;
    const r = earlier ? { ok: true as const, id: earlier } : await logTrial(client, batch, input);
    retry.current = r.ok ? null : { entry: sameEntry, since: retry.current?.entry === sameEntry ? retry.current.since : new Date(Date.now() - 10 * 60_000).toISOString() };
    if (r.ok) { setName(''); setPhone(''); setNote(''); setAdding(false); setNotice('Trial request saved. Nothing is held for this child yet.'); await load(); } else setError(r.reason);
    lock.current = false; setBusy(false);
  }
  async function decide(row: TrialRow, d: Decision | 'cancelled') {
    if (busy || lock.current) return; const bad = refuseWords(reply, row); if (bad) { setError(bad); return; }
    lock.current = true; setBusy(true); setError('');
    const chosenNote = d === 'declined' ? [declineBy[row.id] ?? DECLINE_REASONS[0], reply.trim()].filter(Boolean).join(' · ') : reply;
    const r = await decideTrial(client, row.id, d, chosenNote);
    if (!r.ok) { setError(r.reason); lock.current = false; setBusy(false); return; }
    const fresh = rows!.map(x => x.id === row.id ? { ...x, status: d, decision_note: chosenNote.trim() || null } : x); setRows(fresh);
    setNotice(`${row.child_name}: ${STATUS[d].toLowerCase()}. ${d === 'accepted' ? 'A seat is held for 48 hours and nobody is enrolled automatically.' : d === 'cancelled' ? 'The request is closed and any held seat is free again.' : 'No seat is held and nobody is enrolled automatically.'}`); setReply(''); lock.current = false; setBusy(false); void load();
  }
  // G1: propose a time, seat offer, family reply, enrol. One action at a time; typed text is kept when a save fails.
  async function act(run: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError('');
    const r = await run(); if (r.ok) { setNotice(done); after?.(); await load(); } else { setError(r.reason); await load(); }
    lock.current = false; setBusy(false);
  }
  const extras = (r: TrialRow) => {
    if (CLOSED.includes(r.status)) return null;
    const same = !!sameBy[r.id] || ((r.status === 'accepted' || canEnrol(r)) && rosterNames.has(nameKey(r.child_name))), confirmed = !!confirmBy[r.id];
    const ph = trialWhatsappPhone(r.guardian_phone); const wa = (t: string, label: string, words = '') => ph ? <Btn label={label} soft onPress={() => { const bad = wordsProblem(words, r); if (bad) { setError(bad); if (bad === NAMES_UNCHECKED) void load(); return; } setError(''); openWa(ph!, t); }} /> : null;
    const time = timeBy[r.id] ?? '', guardian = guardBy[r.id] ?? '';
    return <View>
      <TextInput accessibilityLabel={`Proposed day and time for ${r.child_name}`} value={time} onChangeText={v => setTimeBy(m => ({ ...m, [r.id]: v.slice(0, 120) }))} placeholder="Proposed day and time, e.g. Saturday 4 pm" style={s.input} />
      <Btn label={`Propose a time for ${r.child_name}`} soft disabled={busy} onPress={() => { const bad = checkProposal(time) ?? refuseWords(time, r); if (bad) { setError(bad); return; } void act(() => proposeTrialTime(client, r.id, time), `Time proposed for ${r.child_name}. No place is held.`, () => setTimeBy(m => ({ ...m, [r.id]: '' }))); }} />
      {!!r.proposed_time && <Text style={s.small}>Proposed: {r.proposed_time}</Text>}
      {r.status === 'proposed' && <Text style={s.small}>Not booked. The parent must confirm.</Text>}
      {!!r.proposed_time && wa(proposeText({ academy: academyName, batch: familyClass, child: r.child_name, time: r.proposed_time }), `Send proposed time to ${r.child_name} on WhatsApp`, r.proposed_time)}
      {r.status === 'waitlisted' && !r.seat_offered_at && nextWaitlisted(rows ?? [], new Date())?.id === r.id && <Btn label={`Offer seat to ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => offerTrialSeat(client, r.id), `Seat offer recorded for ${r.child_name}. Send the message, then log the family's reply.`); }} />}
      {r.status === 'waitlisted' && !!r.seat_offered_at && !r.family_reply && <View>
        <Text style={s.small}>Seat offered. Waiting for the family's reply.</Text>
        {wa(seatOfferText({ academy: academyName, batch: familyClass, child: r.child_name }), `Send seat offer message to ${r.child_name} on WhatsApp`)}
        <Btn label={`Family said yes for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'accepted'), `${r.child_name}'s family said yes. You can enrol now.`); }} />
        <Btn label={`Family said no for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'declined'), `${r.child_name}'s family said no. The request is closed.`); }} />
      </View>}
      {r.status === 'accepted' && !r.family_reply && <View>
        <Text style={s.small}>Accepted. Waiting for the family's reply.</Text>
        <Btn label={`Family said yes for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'accepted'), `${r.child_name}'s family said yes. You can enrol now.`); }} />
        <Btn label={`Family said no for ${r.child_name}`} soft disabled={busy} onPress={() => { void act(() => logSeatReply(client, r.id, 'declined'), `${r.child_name}'s family said no. The request is closed.`); }} />
      </View>}
      {canEnrol(r) && <TextInput accessibilityLabel={`Guardian name for ${r.child_name} (optional)`} value={guardian} onChangeText={v => setGuardBy(m => ({ ...m, [r.id]: v.slice(0, 100) }))} placeholder="Guardian name (optional), saved when you enrol" style={s.input} />}
      {same && <View accessibilityRole="alert"><Text style={s.warn}>A child with this name already exists. Records are never merged by name.</Text><Text style={s.small}>Enrolling creates a new child record. If it is the same child, add them from the roster instead.</Text></View>}
      {same && <Text style={s.bold}>Parent confirmed joining?</Text>}
      {same && <Pressable accessibilityRole="checkbox" accessibilityLabel={`Yes, confirmed for ${r.child_name}`} accessibilityState={{ checked: confirmed }} onPress={() => { setConfirmBy(m => ({ ...m, [r.id]: !m[r.id] })); setError(''); }} style={[s.chip, confirmed && s.chipOn]}><Text style={confirmed ? s.btnText : s.softText}>Yes, confirmed</Text></Pressable>}
      {canEnrol(r) && <Btn label={`Enrol ${r.child_name}`} disabled={busy} onPress={() => { if (same && !confirmed) { setError('Record the parent’s confirmation first.'); return; } void act(async () => { const e = await enrolTrialChild(client, r.id, guardian, same && confirmed); if (!e.ok && isSameNameRefusal(e.reason)) setSameBy(m => ({ ...m, [r.id]: true })); return e.ok ? { ok: true as const } : e; }, `${r.child_name} is enrolled in ${batchName} as a new child record. Send the welcome message.`, () => { setGuardBy(m => ({ ...m, [r.id]: '' })); onEnrolled?.(); }); }} />}
      <Btn label={`Cancel request for ${r.child_name}`} soft disabled={busy} onPress={() => { void decide(r, 'cancelled'); }} />
    </View>;
  };
  // null: no message to send (declined, or no number WhatsApp can use).
  const reachOut = (row: TrialRow): (() => void) | null => {
    const ph = trialWhatsappPhone(row.guardian_phone); if (row.family_reply === 'declined' || !ph) return null;
    return () => {
      const note = row.decision_note ?? '', bad = wordsProblem(note, row);
      if (bad === NAMES_UNCHECKED) { setError(bad); void load(); return; }
      setError(''); if (bad) setNotice(NOTE_LEFT_OUT);
      openWa(ph, replyText({ academy: academyName, batch: familyClass, child: row.child_name, decision: row.status as Decision, note: bad ? '' : note, position: waitlistPosition(rows ?? [], row.id) }));
    };
  };
  if (loadFailed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Trial requests</Text><Text accessibilityRole="alert" style={s.err}>Trial requests could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!rows) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Trial requests</Text><Text style={s.small}>Loading…</Text></View>;
  const open = rows.filter(r => r.status === 'requested' || r.status === 'proposed' || r.status === 'waitlisted'), accepted = rows.filter(r => r.status === 'accepted'), closed = rows.filter(r => CLOSED.includes(r.status)).slice(-5), done = [...accepted, ...closed];
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Trial requests</Text>
    <Text style={s.small}>Private to you. Accepting a request holds one seat for 48 hours; it does not enrol anyone.</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {!rows.length && <Text style={s.small}>No trial requests yet.</Text>}
    {rows.some(r => r.status === 'waitlisted') && <Text style={s.small}>A free seat is offered to one waiting family at a time, oldest first.</Text>}
    {open.map(r => { const pos = waitlistPosition(rows, r.id); return <View key={r.id} style={s.row}>
      <Text style={s.bold}>{r.child_name} · {STATUS[r.status]}{pos ? ` (number ${pos})` : ''}</Text>
      {!!holdLabel(r, new Date()) && <Text style={s.small}>{holdLabel(r, new Date())}</Text>}
      {!!r.note && <Text style={s.small}>{r.note}</Text>}
      {canAccept(r) ? <Btn label={`Accept ${r.child_name}`} onPress={() => { void decide(r, 'accepted'); }} disabled={busy} /> : <Text style={s.small}>Propose a time before accepting.</Text>}
      {(r.status === 'requested' || r.status === 'proposed') && <Btn label={`Waitlist ${r.child_name}`} soft onPress={() => { void decide(r, 'waitlisted'); }} disabled={busy} />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        {DECLINE_REASONS.map(reason => {
          const on = (declineBy[r.id] ?? DECLINE_REASONS[0]) === reason;
          return <Pressable key={reason} accessibilityRole="radio" accessibilityLabel={`Decline reason ${reason} for ${r.child_name}`} accessibilityState={{ checked: on }} onPress={() => setDeclineBy(m => ({ ...m, [r.id]: reason }))} style={[s.chip, on && s.chipOn]}><Text style={on ? s.btnText : s.softText}>{reason}</Text></Pressable>;
        })}
      </View>
      <Btn label={`Decline ${r.child_name}`} soft onPress={() => { void decide(r, 'declined'); }} disabled={busy} />
      {extras(r)}
    </View>; })}
    {open.length > 0 && <TextInput accessibilityLabel="Message to the family (optional)" value={reply} onChangeText={v => setReply(v.slice(0, 300))} placeholder="Message to the family (optional), used with the next decision" style={s.input} />}
    {done.map(r => { const send = reachOut(r); return <View key={r.id} style={s.row}><Text style={s.bold}>{r.child_name} · {STATUS[r.status]}</Text>{!!holdLabel(r, new Date()) && <Text style={s.small}>{holdLabel(r, new Date())}</Text>}{r.status === 'expired' && <Text style={s.small}>No reply in time, so the seat went back. You can offer another time.</Text>}{extras(r)}{r.status === 'enrolled' ? (trialWhatsappPhone(r.guardian_phone) ? <Btn label={`Send welcome to ${r.child_name} on WhatsApp`} soft onPress={() => { openWa(trialWhatsappPhone(r.guardian_phone)!, welcomeText({ academy: academyName, batch: familyClass, child: r.child_name })); }} /> : <Text style={s.small}>{noWhatsappReason(r.guardian_phone, 'message')}</Text>) : r.family_reply === 'declined' ? <Text style={s.small}>The family declined the seat offer. No message needed.</Text> : send ? <Btn label={`Reply to ${r.child_name} on WhatsApp`} soft onPress={send} /> : <Text style={s.small}>{noWhatsappReason(r.guardian_phone, 'reply')}</Text>}</View>; })}
    {rows.filter(r => r.status === 'waitlisted').map(r => { const send = reachOut(r); return send ? <Btn key={r.id} label={`Tell ${r.child_name}'s family their waitlist place`} soft onPress={send} /> : null; })}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {adding ? <View>
      <TextInput accessibilityLabel="Trial child name" value={name} onChangeText={v => { setName(v); setError(''); }} placeholder="Child's name" style={s.input} />
      <TextInput accessibilityLabel="Trial guardian phone" value={phone} onChangeText={setPhone} placeholder="Guardian phone with country code (optional)" style={s.input} />
      <TextInput accessibilityLabel="Trial note" value={note} onChangeText={setNote} placeholder="Note (optional)" style={s.input} />
      <Btn label="Save trial request" onPress={() => { void add(); }} disabled={busy} /><Btn label="Cancel" soft onPress={() => { setAdding(false); setError(''); }} disabled={busy} />
    </View> : <Btn label="Add a trial request" soft onPress={() => { setAdding(true); setNotice(''); }} />}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, warn: { color: '#8A4B00', fontWeight: '700', marginTop: 6 }, chip: { alignSelf: 'flex-start', borderWidth: 1, borderColor: c.text, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 12, marginTop: 6 }, chipOn: { backgroundColor: c.text }, row: { marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
