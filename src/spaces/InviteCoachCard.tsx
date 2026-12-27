import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { useLook } from '../ui/v6/look';
import { invitedService } from '../v6/invited/service';
import { buildCoachInviteLink, inviteService, type InviteRow } from './links';
import { Btn, day, ui } from './ui';

// FB16 S4b-UI (A5 #6, B1): the owner invites a coach by link, with or without a class. The details typed here are the owner's private proposal until the
// coach confirms them; the link carries only a random token. The link is shown once.
type Client = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: unknown }> };
type Batch = { id: string; name: string };
const copyText = async (t: string) => { try { await globalThis.navigator.clipboard.writeText(t); return true; } catch { return false; } };
const LABEL: Record<InviteRow['status'], string> = { pending: 'Pending invite', accepted: 'Accepted', declined: 'Declined', revoked: 'Cancelled', expired: 'Expired' };
export type InviteCoachProps = { academy: string; client?: Client | null; loadBatches?: () => Promise<Batch[]>; origin?: string; copy?: (t: string) => Promise<boolean> };
/** The engine: every request, check and message. Shared by this card and the V6 one (src/v6/extra/Staff.tsx). */
export function useInviteCoach({ academy, client = supabase as unknown as Client | null, loadBatches, origin = globalThis.location?.origin ?? '', copy = copyText }: InviteCoachProps) {
  const [rows, setRows] = useState<InviteRow[] | null>(null), [failed, setFailed] = useState(false), [batches, setBatches] = useState<Batch[]>([]);
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [email, setEmail] = useState(''), [cls, setCls] = useState<string | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [link, setLink] = useState(''), [copied, setCopied] = useState(''), [confirm, setConfirm] = useState<string | null>(null);
  const [asked, setAsked] = useState<{ id: string; name: string }[]>([]); // V6-SCR-12: "Ask the owner to change it"
  const lock = useRef(false), { t } = useLook();
  useEffect(() => { let live = true; setAsked([]); void invitedService.roleRequests(client, academy).then(r => { if (live) setAsked(r); }); return () => { live = false; }; }, [academy, client]);
  const load = useCallback(async () => {
    const r = await inviteService.list(client, academy); if (!r.ok) { setFailed(true); return false; }
    try { if (loadBatches) setBatches(await loadBatches()); else if (client && (client as { from?: unknown }).from) { const q = await (client as unknown as { from: (t: string) => any }).from('batches').select('id,name').eq('academy_id', academy).is('archived_at', null).order('name'); if (!q.error) setBatches((q.data ?? []) as Batch[]); } } catch { /* the class list is optional: an invite may have no class */ }
    setRows(r.rows); setFailed(false); return true;
  }, [academy, client, loadBatches]);
  useEffect(() => { setRows(null); setFailed(false); void load(); }, [load]);
  async function create() {
    if (busy || lock.current) return;
    const profile: Record<string, unknown> = { name: name.trim() }; if (phone.trim()) profile.phone = phone.trim();
    if (!name.trim()) { setError(t('staff.enter-coach-name')); return; }
    lock.current = true; setBusy(true); setError(''); setNotice(''); setCopied('');
    try {
      const r = await inviteService.create(client, { academy, classId: cls, profile, email }, t);
      if (!r.ok) { setError(r.reason); return; }
      setLink(buildCoachInviteLink(origin, r.token)); setName(''); setPhone(''); setEmail(''); setCls(null);
      setNotice((await load()) ? t('staff.link-created') : `${t('staff.link-created')} ${t('staff.list-not-refreshed')}`);
    } finally { lock.current = false; setBusy(false); }
  }
  async function cancel(id: string) {
    setConfirm(null); if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    try { const r = await inviteService.revoke(client, id, t); if (!r.ok) setError(r.reason); else { await load(); setNotice(t('staff.invite-now-cancelled')); } } finally { lock.current = false; setBusy(false); }
  }
  return { rows, failed, setFailed, batches, name, setName, phone, setPhone, email, setEmail, cls, setCls, busy, error, notice, link, setLink, copied, setCopied, confirm, setConfirm, asked, setAsked, load, create, cancel, client, copy };
}
export function InviteCoachCard(props: InviteCoachProps) {
  const { rows, failed, setFailed, batches, name, setName, phone, setPhone, email, setEmail, cls, setCls, busy, error, notice, link, setLink, copied, setCopied, confirm, setConfirm, asked, setAsked, load, create, cancel, client, copy } = useInviteCoach(props);
  return <View style={ui.card}>
    <Text accessibilityRole="header" style={ui.title}>Invite a coach</Text>
    <Text style={ui.small}>Send a link to a coach who teaches for you. Pick a class, or leave it for later. What you type about them is private to you until the coach confirms it, and the link never contains it. The link works once and ends in 14 days.</Text>
    {failed ? <><Text style={ui.err} accessibilityRole="alert">Invites could not be loaded.</Text><Btn label="Try again" soft onPress={() => { setFailed(false); void load(); }} /></> : rows === null ? <Text style={ui.small}>Loading…</Text> : <>
      <TextInput accessibilityLabel="Coach name" value={name} onChangeText={setName} maxLength={100} placeholder="Coach’s name" placeholderTextColor={c.muted} style={ui.input} />
      <TextInput accessibilityLabel="Coach phone" value={phone} onChangeText={setPhone} maxLength={30} keyboardType="phone-pad" placeholder="Phone (optional)" placeholderTextColor={c.muted} style={ui.input} />
      <TextInput accessibilityLabel="Coach email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Only this email can accept (optional)" placeholderTextColor={c.muted} style={ui.input} />
      {batches.length === 0 ? <Text style={ui.small}>No classes yet: the coach joins first and you can give them a class later.</Text> : <><Text style={ui.small}>One class to start with. You can give them more after they join.</Text><View role="radiogroup" aria-label="Class to start with" style={ui.line}><Pressable accessibilityRole="radio" accessibilityLabel="No class yet" accessibilityState={{ checked: cls === null }} aria-checked={cls === null} onPress={() => setCls(null)} style={[ui.chip, cls === null && ui.chipOn]}><Text style={cls === null ? ui.chipOnText : ui.softText}>No class yet</Text></Pressable>{batches.map(b => <Pressable key={b.id} accessibilityRole="radio" accessibilityLabel={`Class ${b.name}`} accessibilityState={{ checked: cls === b.id }} aria-checked={cls === b.id} onPress={() => setCls(b.id)} style={[ui.chip, cls === b.id && ui.chipOn]}><Text style={cls === b.id ? ui.chipOnText : ui.softText}>{b.name}</Text></Pressable>)}</View></>}
      {asked.map(q => <View key={q.id} style={ui.row}><Text style={ui.bold}>{q.name} asked you to change their role.</Text>
        <Btn label="Done" a11y={`Done with ${q.name}’s request`} soft onPress={() => { void invitedService.roleRequestSeen(client, q.id).then(ok => { if (ok) setAsked(x => x.filter(y => y.id !== q.id)); }); }} /></View>)}
      {!!error && <Text style={ui.err} accessibilityRole="alert">{error}</Text>}
      {!!notice && <Text style={ui.ok} accessibilityLiveRegion="polite">{notice}</Text>}
      <Btn label="Create invite link" disabled={busy} onPress={() => { void create(); }} />
      {!!link && <View style={ui.row}>
        <TextInput accessibilityLabel="Invite link" value={link} editable={false} selectTextOnFocus style={ui.input} />
        <View style={ui.line}><Btn label="Copy link" onPress={() => { void copy(link).then(ok => setCopied(ok ? 'Link copied.' : 'Could not copy. Select the link and copy it yourself.')); }} /><Btn label="Hide link" soft onPress={() => { setLink(''); setCopied(''); }} /></View>
        {!!copied && <Text style={ui.small} accessibilityLiveRegion="polite">{copied}</Text>}
      </View>}
      {rows.length === 0 ? <Text style={ui.small}>No invites yet.</Text> : rows.map((i, n) => <View key={i.id} style={ui.row}>
        <Text style={ui.bold}>{i.name || 'Coach'} · {LABEL[i.status]}</Text>
        <Text style={ui.small}>{i.className ?? 'No class yet'}{i.email ? ` · for ${i.email}` : ''} · {i.status === 'pending' ? `link works until ${day(i.expiresAt)}` : `created ${day(i.createdAt)}`}</Text>
        {i.status === 'pending' && (confirm === i.id ? <View style={ui.line}><Btn label={`Yes, cancel invite ${n + 1}`} disabled={busy} onPress={() => { void cancel(i.id); }} /><Btn label="Keep invite" soft onPress={() => setConfirm(null)} /></View> : <Btn label={`Cancel invite ${n + 1}`} soft disabled={busy} onPress={() => setConfirm(i.id)} />)}
      </View>)}
    </>}
  </View>;
}
