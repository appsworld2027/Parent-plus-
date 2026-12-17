import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { loadStaffBatches } from '../staff/staffBatches';
import { whatsappLink } from '../outbound/familyWhatsapp';
import { personalisedSpaceEnabled, spaceEnv } from '../space';
import { inboxSummary, markSeen, moveToTrials, pageRequests, sortRequests, unansweredQuestionCount, type RpcLike, type VisitorRequest } from './rules';

// Visitor requests (G9): trial requests from the shared coach page. Every request has a next action: contact, then mark seen.
// v4 (QA-DEF-2407): a request carries its batch, age and parent name and moves into Trial requests or the batch waitlist in one tap.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
// A 10-digit Indian mobile number gets +91 so WhatsApp can open it; anything else keeps only the Call button.
const intl = (p: string) => p.startsWith('+') ? p : /^[6-9]\d{9}$/.test(p) ? `+91${p}` : p;
// V4+ W3.8 (lane L10, additive, flag personalisedSpace): a counts line (new requests, unanswered questions; 10.11) and paging,
// 25 per page (ARCHITECTURE section 17). The unanswered-questions count is passed in by the host (FAQ, lane L8).
export function VisitorRequestsCard({ academy, client = supabase as unknown as Client | null, openLink = (u: string) => Linking.openURL(u), v4plus = personalisedSpaceEnabled({ env: spaceEnv() }), unansweredQuestions }:
  { academy?: string; client?: Client | null; openLink?: (u: string) => unknown; v4plus?: boolean; unansweredQuestions?: number }) {
  const [rows, setRows] = useState<VisitorRequest[] | null>(null), [failed, setFailed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]), [choosing, setChoosing] = useState<string | null>(null), [done, setDone] = useState(''), [pages, setPages] = useState(1);
  const lock = useRef(false);
  const load = useCallback(async () => {
    if (!client) { setFailed(true); return; }
    try { // unseen first so a pile of old seen rows can never hide a new request
      const base = (st: string) => client.from('visitor_requests').select('id,child_name,guardian_phone,note,status,created_at,batch_id,kind,child_age,parent_first_name,trial_request_id').eq('status', st);
      const [n, o] = await Promise.all([base('new').order('created_at', { ascending: true }).limit(100), base('seen').order('created_at', { ascending: false }).limit(20)]);
      if (n.error || o.error) throw n.error ?? o.error; setRows([...(n.data ?? []), ...(o.data ?? [])] as VisitorRequest[]); setFailed(false);
    } catch { setFailed(true); }
    try { // batch names and the picker for old requests; if this fails the requests still show and moving says why
      // P121: a Coach reads names through staff_batch_list (needs the academy); owner and admin keep the table read.
      const coach = academy ? await loadStaffBatches(academy) : null;
      const b = coach ? { data: coach.slice(0, 50), error: null } : await client.from('batches').select('id,name').is('archived_at', null).order('name', { ascending: true }).limit(50); if (!b.error) setBatches((b.data ?? []) as { id: string; name: string }[]);
    } catch { /* keep the list usable without batch names */ }
  }, [client, academy]);
  useEffect(() => { void load(); }, [load]);
  async function seen(id: string) { if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); const r = await markSeen(client, id); if (r.ok) await load(); else setError(r.reason); lock.current = false; setBusy(false); }
  async function move(r: VisitorRequest, batch: string | null) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setDone('');
    const res = await moveToTrials(client, r.id, batch); const name = batches.find(b => b.id === (batch ?? r.batch_id))?.name ?? 'that batch';
    if (res.ok) { setChoosing(null); setDone(r.kind === 'waitlist' && !batch ? `${r.child_name} is on the ${name} waitlist. Offer a seat from Trial requests when one opens.` : `${r.child_name} is now in Trial requests. Propose a time there.`); await load(); } else setError(res.reason);
    lock.current = false; setBusy(false);
  }
  const bname = (id?: string | null) => batches.find(b => b.id === id)?.name ?? 'a batch';
  if (failed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Trial requests from your page</Text><Text accessibilityRole="alert" style={s.err}>Requests could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!rows) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Trial requests from your page</Text><Text style={s.small}>Loading…</Text></View>;
  const sorted = sortRequests(rows), shown = v4plus ? Array.from({ length: pages }, (_, i) => pageRequests(rows, i).rows).flat() : sorted;
  const list = shown, more = v4plus && pageRequests(rows, pages - 1).hasMore;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Trial requests from your page</Text>
    {v4plus && <Text style={s.small}>{inboxSummary(rows, unansweredQuestions ?? unansweredQuestionCount(rows)).label}</Text>}
    {!list.length && <Text style={s.small}>No requests yet. They appear here when a family uses the form on your shared page.</Text>}
    {list.map(r => { const link = whatsappLink(intl(r.guardian_phone), `Hello, thank you for asking about a trial class for ${r.child_name}. When would suit you?`); return <View key={r.id} style={s.row}>
      <Text style={s.bold}>{r.status === 'new' ? 'New · ' : ''}{r.child_name} · {r.guardian_phone}</Text>
      {!!r.batch_id && <Text style={s.small}>{r.kind === 'waitlist' ? 'Waitlist' : 'Trial'} · {bname(r.batch_id)}{r.child_age ? ` · age ${r.child_age}` : ''}{r.parent_first_name ? ` · parent ${r.parent_first_name}` : ''}</Text>}
      {!!r.note && <Text style={s.small}>{r.note}</Text>}
      {r.trial_request_id ? <Text style={s.small}>Moved to Trial requests</Text>
        : r.batch_id ? <Btn label={r.kind === 'waitlist' ? `Add ${r.child_name} to the waitlist` : `Move ${r.child_name} to Trial requests`} disabled={busy} onPress={() => { void move(r, null); }} />
        : choosing === r.id ? (batches.length ? batches.map(b => <Btn key={b.id} label={`Move ${r.child_name} to ${b.name}`} disabled={busy} onPress={() => { void move(r, b.id); }} />) : <Text style={s.small}>Add a batch first, then move this request into it.</Text>)
        : <Btn label={`Add ${r.child_name} to a batch as a trial request`} soft disabled={busy} onPress={() => { setChoosing(r.id); setError(''); }} />}
      <Btn label={`Call ${r.child_name}`} soft onPress={() => { Promise.resolve().then(() => openLink(`tel:${intl(r.guardian_phone)}`)).catch(() => setError('Could not start the call. Dial the number shown.')); }} />
      {link && <Btn label={`Reply on WhatsApp to ${r.child_name}`} soft onPress={() => { Promise.resolve().then(() => openLink(link)).catch(() => setError('Could not open WhatsApp. Call the number instead.')); }} />}
      {r.status === 'new' && <Btn label={`Mark ${r.child_name} as seen`} disabled={busy} onPress={() => { void seen(r.id); }} />}
    </View>; })}
    {more && <Btn label="Show more requests" soft onPress={() => setPages(n => n + 1)} />}
    {!!done && <Text accessibilityRole="alert" style={s.bold}>{done}</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { marginTop: 10 },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
