import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { localParts, wallTime } from './model';
import { createMakeupSlot, proposeMakeupSlot, type Member, type RpcLike } from './makeup';

// S-35 coach screen: families asked for a make-up, the coach proposes a class with room. Never changes attendance or the original class. Families are told in the app only.
type Client = RpcLike & { from: (t: string) => any };
type Req = { id: string; student_id: string; original_session_id: string; reason: string; status: 'requested' | 'proposed' | 'accepted' | 'expired'; slot_id: string | null; expires_at: string | null };
type Slot = { id: string; starts_at: string; capacity: number; booked_base: number };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} aria-disabled={!!disabled} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export const booked = (sl: Slot, reqs: Req[]) => sl.booked_base + reqs.filter(r => r.slot_id === sl.id && r.status === 'accepted').length;
export const roomText = (sl: Slot, reqs: Req[]) => { const b = booked(sl, reqs); return b >= sl.capacity ? `Full, ${b} of ${sl.capacity}` : `${b} of ${sl.capacity} booked`; };
export function MakeupProposeCard({ academy, batch, timezone, members, client = supabase as unknown as Client | null }: { academy: string; batch: string; timezone: string; members: Member[]; client?: Client | null }) {
  const [data, setData] = useState<{ requests: Req[]; slots: Slot[] } | null>(null), [loadFailed, setLoadFailed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const uid = `makeup${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const [date, setDate] = useState(''), [time, setTime] = useState(''), [cap, setCap] = useState('8'), [already, setAlready] = useState('0');
  const lock = useRef(false);
  const load = useCallback(async () => {
    if (!client) { setLoadFailed(true); return; }
    try {
      const [rq, sl] = await Promise.all([client.from('makeup_requests').select('id,student_id,original_session_id,reason,status,slot_id,expires_at').eq('academy_id', academy).order('requested_at', { ascending: false }).limit(200), client.from('makeup_slots').select('id,starts_at,capacity,booked_base').eq('academy_id', academy).eq('batch_id', batch).order('starts_at', { ascending: true }).limit(100)]);
      if (rq.error || sl.error) throw rq.error ?? sl.error;
      setData({ requests: Array.isArray(rq.data) ? rq.data : [], slots: Array.isArray(sl.data) ? sl.data : [] }); setLoadFailed(false);
    } catch { setLoadFailed(true); }
  }, [academy, batch, client]);
  useEffect(() => { setData(null); setError(''); setNotice(''); void load(); }, [load]);
  async function act(run: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    const r = await run(); if (r.ok) setNotice(done); else setError(r.reason);
    await load(); lock.current = false; setBusy(false);
  }
  const name = (id: string) => members.find(m => m.id === id)?.name ?? 'Student';
  const when = (iso: string) => { const p = localParts(iso, timezone); return `${p.date} ${p.time}`; };
  if (loadFailed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Make-up requests</Text><Text accessibilityRole="alert" style={s.err}>Make-up requests could not be loaded. Nothing was changed.</Text><Btn label="Try again: make-up requests" soft onPress={() => { void load(); }} /></View>;
  if (!data) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Make-up requests</Text><Text style={s.small}>Loading…</Text></View>;
  const waiting = data.requests.filter(r => r.status === 'requested'), open = data.requests.filter(r => r.status === 'proposed');
  function addClass() {
    const capacity = Number(cap), base = Number(already);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) { setError('Enter the date as 2026-12-12 and the time as 16:00.'); return; }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100) { setError('Class size must be 1 to 100.'); return; }
    if (!Number.isInteger(base) || base < 0 || base > capacity) { setError('Already booked must be from 0 to the class size.'); return; }
    let at: string; try { at = wallTime(date, time, timezone); } catch { setError('That date and time is not valid. Check it and try again.'); return; }
    void act(() => createMakeupSlot(client, batch, at, capacity, base), 'Make-up class added.');
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Make-up requests</Text>
    <Text style={s.small}>Private to you. A make-up does not change attendance or the class that was missed. Families see your proposal in the app only.</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {!waiting.length && !open.length && <Text style={s.small}>No make-up requests right now.</Text>}
    {waiting.map(r => { const n = name(r.student_id); return <View key={r.id} style={s.row}>
      <Text style={s.bold}>{n} · {r.reason === 'excused' ? 'excused' : 'class cancelled'} · waiting for a class</Text>
      {!data.slots.length && <Text style={s.small}>Add a make-up class below first.</Text>}
      {data.slots.map(sl => { const full = booked(sl, data.requests) >= sl.capacity, label = `Propose this class to ${n}: ${roomText(sl, data.requests)}`; return <View key={sl.id}><Text style={s.small}>{when(sl.starts_at)} · {roomText(sl, data.requests)}</Text><Btn label={label} soft disabled={busy || full} onPress={() => { if (full) return; void act(() => proposeMakeupSlot(client, r.id, sl.id), 'Proposed. The family sees it in the app only.'); }} /></View>; })}
    </View>; })}
    {open.map(r => <View key={r.id} style={s.row}><Text style={s.bold}>{name(r.student_id)} · proposed</Text><Text style={s.small}>{(() => { const sl = data.slots.find(x => x.id === r.slot_id); return sl ? when(sl.starts_at) : 'Class proposed'; })()}{r.expires_at ? ` · answer by ${localParts(r.expires_at, timezone).date}` : ''}</Text></View>)}
    <Text style={[s.bold, { marginTop: 14 }]}>Add a make-up class</Text>
    {/* S-35 C4 (P97): each field has a visible label that is also its accessible name (aria-labelledby); ids are unique per card. */}
    {([['date', 'Date', 'Make-up class date', date, setDate, 'e.g. 2026-12-12'], ['time', 'Time', 'Make-up class time', time, setTime, 'e.g. 16:00'], ['cap', 'Capacity', 'Make-up class capacity', cap, setCap, 'Class size'], ['booked', 'Already booked', 'Make-up class already booked', already, setAlready, 'Places already taken']] as [string, string, string, string, (v: string) => void, string][]).map(([key, label, a11y, value, set, hint]) => <View key={key}>
      <Text nativeID={`${uid}-${key}`} style={s.label}>{label}</Text>
      <TextInput accessibilityLabel={a11y} aria-labelledby={`${uid}-${key}`} value={value} onChangeText={set} placeholder={hint} style={s.input} />
    </View>)}
    <Btn label="Add make-up class" disabled={busy} onPress={addClass} />
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { marginTop: 10 }, label: { color: c.text, fontWeight: '600', marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
