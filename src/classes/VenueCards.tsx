import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { checkVenue, moveText, saveVenueNote, venueEndWarning, type Move, type RpcLike } from './venue';
import { RentalEndField } from '../provider/RentalEndField';
import { localParts } from './model';

// G4. Venue and rent notes and reschedule history for one batch. Private to the coach; the Parent app never reads these.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;

// `owner` (default true): the rental end field is shown to the academy owner only; the database also refuses anyone else (save_venue_rental_end).
// G6 F5 (P118): "today" is the academy's own calendar day (as MyWeekCard), never the UTC day. A caller may pass `timezone`;
// otherwise it is read from the academy, and the academy default (Asia/Kolkata) is used when it cannot be read.
const DEFAULT_TZ = 'Asia/Kolkata';
export function VenueNoteCard({ academy, batch, owner = true, timezone, now, client = supabase as unknown as Client | null }: { academy: string; batch: string; owner?: boolean; timezone?: string; now?: Date; client?: Client | null }) {
  const [tz, setTz] = useState(timezone ?? DEFAULT_TZ);
  useEffect(() => {
    if (timezone) { setTz(timezone); return; }
    let live = true;
    void (async () => { try { const r = await client?.from('academies').select('timezone').eq('id', academy).maybeSingle(); const t = r?.data?.timezone; if (live && typeof t === 'string' && t) setTz(t); } catch { /* keep the default */ } })();
    return () => { live = false; };
  }, [academy, client, timezone]);
  let today: string; try { today = localParts((now ?? new Date()).toISOString(), tz).date; } catch { today = localParts((now ?? new Date()).toISOString(), DEFAULT_TZ).date; }
  const [venue, setVenue] = useState(''), [rent, setRent] = useState(''), [loaded, setLoaded] = useState(false), [loadFailed, setLoadFailed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [endsOn, setEndsOn] = useState<string | null>(null);
  const lock = useRef(false);
  const load = useCallback(async () => {
    if (!client) { setLoadFailed(true); return; }
    try { const r = await client.from('batch_venue_notes').select('venue,rent_note,rent_ends_on').eq('academy_id', academy).eq('batch_id', batch).maybeSingle(); if (r.error) throw r.error; setVenue(r.data?.venue ?? ''); setRent(r.data?.rent_note ?? ''); setEndsOn((r.data as { rent_ends_on?: string | null } | null)?.rent_ends_on ?? null); setLoaded(true); setLoadFailed(false); }
    catch { setLoadFailed(true); }
  }, [academy, batch, client]);
  useEffect(() => { setLoaded(false); setError(''); setNotice(''); void load(); }, [load]);
  async function save() {
    if (busy || lock.current) return; const bad = checkVenue(venue, rent); if (bad) { setError(bad); return; }
    lock.current = true; setBusy(true); setError(''); const r = await saveVenueNote(client, batch, venue, rent);
    if (r.ok) setNotice(venue.trim() || rent.trim() ? 'Venue note saved.' : 'Venue note cleared.'); else setError(r.reason);
    lock.current = false; setBusy(false);
  }
  if (loadFailed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Venue and rent</Text><Text accessibilityRole="alert" style={s.err}>Venue note could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!loaded) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Venue and rent</Text><Text style={s.small}>Loading…</Text></View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Venue and rent</Text>
    <Text style={s.small}>Private to you. Families never see this note.</Text>
    {!!venueEndWarning(endsOn, today) && <Text accessibilityRole="alert" style={s.err}>Ends within 45 days</Text>}
    <TextInput accessibilityLabel="Venue" value={venue} onChangeText={v => { setVenue(v); setNotice(''); setError(''); }} placeholder="Venue, e.g. community hall" style={s.input} />
    <TextInput accessibilityLabel="Rent or booking note" value={rent} onChangeText={v => { setRent(v); setNotice(''); setError(''); }} placeholder="Rent or booking note (optional)" style={s.input} />
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}{!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    <Btn label="Save venue note" disabled={busy} onPress={() => { void save(); }} />
    {owner && <RentalEndField key={`rent-end-${batch}-${endsOn ?? ''}`} batch={batch} initial={endsOn ?? null} today={today} client={client} />}
  </View>;
}

export function RescheduleHistoryCard({ academy, batch, timezone, client = supabase as unknown as Client | null }: { academy: string; batch: string; timezone: string; client?: Client | null }) {
  const [moves, setMoves] = useState<Move[] | null>(null), [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    if (!client) { setFailed(true); return; }
    try { const r = await client.from('class_reschedules').select('id,old_starts_at,new_starts_at,created_at').eq('academy_id', academy).eq('batch_id', batch).order('created_at', { ascending: false }).limit(10); if (r.error) throw r.error; const rows = r.data ?? []; if (!Array.isArray(rows)) throw new Error('unexpected reply'); setMoves(rows as Move[]); setFailed(false); }
    catch { setFailed(true); }
  }, [academy, batch, client]);
  useEffect(() => { setMoves(null); void load(); }, [load]);
  if (failed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Rescheduled classes</Text><Text accessibilityRole="alert" style={s.err}>Rescheduled classes could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!moves) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Rescheduled classes</Text><Text style={s.small}>Loading…</Text></View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Rescheduled classes</Text>
    {!moves.length ? <Text style={s.small}>No rescheduled classes.</Text> : <Text style={s.small}>Last {moves.length} moves, newest first. Old time → new time.</Text>}
    {moves.map(m => <Text key={m.id} style={s.bold}>{moveText(m, timezone)}</Text>)}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 6 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
