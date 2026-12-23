import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { createInvite, inviteLink, listAssistants, listInvites, removeAssistant, revokeInvite, statusLabel, type AssistantRow, type InviteRow, type RpcLike } from './rules';

// Assistants (G7 step 1, ST-R3, ST-R5, ST-R7, ST-R8): the owner invites a read-only attendance assistant for chosen batches by private link (OD-8: never by e-mail address), and removes them.
type Client = RpcLike & { from: (t: string) => any };
type Batch = { id: string; name: string };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const copyText = async (t: string) => { try { await globalThis.navigator.clipboard.writeText(t); return true; } catch { return false; } };
const invLabel: Record<InviteRow['status'], string> = { pending: 'Pending invite', redeemed: 'Used', revoked: 'Cancelled', expired: 'Expired' };
export type AssistantsProps = { academy: string; client?: Client | null; loadBatches?: () => Promise<Batch[]>; origin?: string; copy?: (t: string) => Promise<boolean> };
/** The engine: every request, check and message. Shared by this card and the V6 one (src/v6/extra/Staff.tsx). */
export function useAssistants({ academy, client = supabase as unknown as Client | null, loadBatches, origin = globalThis.location?.origin ?? '', copy = copyText }: AssistantsProps) {
  const [rows, setRows] = useState<AssistantRow[] | null>(null), [batches, setBatches] = useState<Batch[]>([]), [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string[]>([]), [days, setDays] = useState('90'), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [confirm, setConfirm] = useState<string | null>(null);
  const [invites, setInvites] = useState<InviteRow[]>([]), [link, setLink] = useState(''), [confirmInv, setConfirmInv] = useState<string | null>(null), [inviteError, setInviteError] = useState(''), [copied, setCopied] = useState('');
  const lock = useRef(false);
  const load = useCallback(async (): Promise<boolean> => {
    const r = await listAssistants(client, academy); if (!r.ok) { setFailed(true); return false; }
    try {
      const b = loadBatches ? await loadBatches() : client ? await (async () => { const q = await client.from('batches').select('id,name').eq('academy_id', academy).is('archived_at', null).order('name'); if (q.error) throw q.error; return (q.data ?? []) as Batch[]; })() : [];
      setBatches(b);
    } catch { setFailed(true); return false; }
    const iv = await listInvites(client, academy); setInvites(iv.ok ? iv.rows : []);
    setRows(r.rows); setFailed(false); return true;
  }, [academy, client, loadBatches]);
  useEffect(() => { setRows(null); setFailed(false); void load(); }, [load]);
  async function run(fn: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    try { const r = await fn(); if (r.ok) { after?.(); setNotice((await load()) ? done : `${done} The list could not refresh. Tap Try again.`); } else setError(r.reason); } finally { lock.current = false; setBusy(false); }
  }
  const remove = (id: string) => { setConfirm(null); return run(() => removeAssistant(client, id), 'Assistant removed. Their access ended.'); };
  const makeInvite = () => { setInviteError(''); setCopied(''); return run(async () => { const r = await createInvite(client, academy, { batches: picked, days: Number(days) }); if (!r.ok) { setInviteError(r.reason); return r; } setLink(inviteLink(origin, r.token)); return { ok: true as const }; }, 'Invite link created. Copy it now: it is shown only once.', () => setPicked([])); };
  const cancelInvite = (id: string) => { setConfirmInv(null); return run(() => revokeInvite(client, id), 'Invite cancelled.'); };
  const doCopy = async () => setCopied((await copy(link)) ? 'Link copied.' : 'Could not copy. Select the link and copy it yourself.');
  const toggle = (id: string) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  return { rows, batches, failed, setFailed, picked, days, setDays, busy, error, notice, confirm, setConfirm, invites, link, setLink, confirmInv, setConfirmInv, inviteError, copied, setCopied, load, remove, makeInvite, cancelInvite, doCopy, toggle };
}
export function AssistantsCard(props: AssistantsProps) {
  const { rows, batches, failed, setFailed, picked, days, setDays, busy, error, notice, confirm, setConfirm, invites, link, setLink, confirmInv, setConfirmInv, inviteError, copied, setCopied, load, remove, makeInvite, cancelInvite, doCopy, toggle } = useAssistants(props);
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Assistants</Text>
    <Text style={s.small}>An assistant can see and mark attendance for the batches you choose, and nothing else: no fees, messages, cases or other batches. Access ends on the date shown, or when you remove them.</Text>
    {failed ? <><Text style={s.err} accessibilityRole="alert">Assistants could not be loaded.</Text><Btn label="Try again" soft onPress={() => { setFailed(false); void load(); }} /></> : rows === null ? <Text style={s.small}>Loading…</Text> : <>
      {rows.length === 0 ? <Text style={s.small}>No assistants yet.</Text> : rows.map(r => <View key={r.id} style={s.row}>
        <Text style={s.bold}>{r.email} · {statusLabel(r.status)}</Text>
        <Text style={s.small}>{r.batches.map(b => b.name).join(', ') || 'No batches'} · {r.status === 'removed' ? `removed ${day(r.revoked_at ?? r.expires_at)}` : `access until ${day(r.expires_at)}`}</Text>
        {r.status !== 'removed' && (confirm === r.id ? <View style={s.line}><Btn label={`Yes, remove ${r.email}`} disabled={busy} onPress={() => remove(r.id)} /><Btn label="Keep" soft onPress={() => setConfirm(null)} /></View> : <Btn label={`Remove ${r.email}`} soft disabled={busy} onPress={() => setConfirm(r.id)} />)}
      </View>)}
      <Text style={s.bold}>Invite an assistant by link</Text>
      {batches.length === 0 ? <Text style={s.small}>Add a batch first; an assistant needs at least one.</Text> : <View style={s.line}>{batches.map(b => <Pressable key={b.id} accessibilityRole="checkbox" accessibilityLabel={`Batch ${b.name}`} accessibilityState={{ checked: picked.includes(b.id) }} aria-checked={picked.includes(b.id)} onPress={() => toggle(b.id)} style={[s.chip, picked.includes(b.id) && s.chipOn]}><Text style={picked.includes(b.id) ? s.chipOnText : s.softText}>{b.name}</Text></Pressable>)}</View>}
      <TextInput accessibilityLabel="Access days" value={days} onChangeText={setDays} keyboardType="number-pad" style={s.input} />
      {!!error && error !== inviteError && <Text style={s.err} accessibilityRole="alert">{error}</Text>}
      {!!notice && <Text style={s.ok} accessibilityLiveRegion="polite">{notice}</Text>}
      <Text style={s.small}>Uses the batches and days chosen above. The link works once, for 7 days. Send it only to the person you mean; anyone who opens it while signed in with a verified account joins.</Text>
      {!!inviteError && <Text style={s.err} accessibilityRole="alert">{inviteError}</Text>}
      <Btn label="Create invite link" disabled={busy} onPress={makeInvite} />
      {!!link && <View style={s.row}>
        <TextInput accessibilityLabel="Invite link" value={link} editable={false} selectTextOnFocus style={s.input} />
        <View style={s.line}><Btn label="Copy link" onPress={doCopy} /><Btn label="Hide link" soft onPress={() => { setLink(''); setCopied(''); }} /></View>
        {!!copied && <Text style={s.small} accessibilityLiveRegion="polite">{copied}</Text>}
      </View>}
      {invites.map((i, n) => <View key={i.id} style={s.row}>
        <Text style={s.bold}>{invLabel[i.status]} · {i.batches.map(b => b.name).join(', ') || 'No batches'}</Text>
        <Text style={s.small}>{i.status === 'pending' ? `link works until ${day(i.expires_at)}` : `created ${day(i.created_at)}`} · access {i.valid_days} days after joining</Text>
        {i.status === 'pending' && (confirmInv === i.id ? <View style={s.line}><Btn label={`Yes, cancel invite ${n + 1}`} disabled={busy} onPress={() => cancelInvite(i.id)} /><Btn label="Keep invite" soft onPress={() => setConfirmInv(null)} /></View> : <Btn label={`Cancel invite ${n + 1}`} soft disabled={busy} onPress={() => setConfirmInv(i.id)} />)}
      </View>)}
    </>}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10 }, title: { fontSize: 15.5, fontWeight: '700', color: c.white },
  small: { fontSize: 13, lineHeight: 20, color: c.muted }, bold: { fontSize: 13.5, fontWeight: '700', color: c.white }, err: { color: c.rose, fontSize: 13, lineHeight: 19 }, ok: { color: c.mint, fontSize: 13, lineHeight: 19 },
  row: { gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 }, line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { backgroundColor: c.raised, color: c.white, borderRadius: 12, paddingHorizontal: 12, minHeight: 44, borderWidth: 1, borderColor: c.border },
  btn: { backgroundColor: c.white, minHeight: 44, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, btnText: { color: c.black, fontWeight: '800', fontSize: 13.5 },
  soft: { backgroundColor: c.raised }, softText: { color: c.white, fontWeight: '700', fontSize: 13 },
  chip: { minHeight: 40, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.raised, borderWidth: 1, borderColor: c.border }, chipOn: { backgroundColor: c.white }, chipOnText: { color: c.black, fontWeight: '800', fontSize: 13 },
});
