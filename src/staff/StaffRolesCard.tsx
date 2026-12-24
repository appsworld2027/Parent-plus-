import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { useLook } from '../ui/v6/look';
import { can, canGrant, roleLabel, ROLES, type Role } from './roles';
import { listStaff, revokeStaff, setStaffRole, type StaffRow } from './roleService';

// Admin and coaches (V6, S-40). D-04 (founder, 5 Dec 2026): only the owner adds or removes Admins and Coaches; an Admin sees the list read-only. Coaches and assistants never see this card.
// OD-8: nobody is added by e-mail address. A person joins with the invite link (InviteCoachCard); here the owner changes the role of somebody who joined.
// The database is the real gate (set_staff_role, revoke_staff_role, list_staff); this card only hides what the role cannot use. Fictional data in tests.
type Client = { rpc: (n: string, a?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message?: string } | null }> };
type Batch = { id: string; name: string };
const asRole = (r: unknown): Role | null => (ROLES as readonly unknown[]).includes(r) ? (r as Role) : null;
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export type StaffRolesProps = { role: unknown; academy: string; client?: Client | null; loadBatches?: () => Promise<Batch[]> };
/** The engine: every request, check and message. Shared by this card and the V6 one (src/v6/extra/Staff.tsx). */
export function useStaffRoles({ role, academy, client = supabase as unknown as Client | null, loadBatches }: StaffRolesProps) {
  const me = asRole(role), allowed = can(me, 'staff_assistants'); // owner and admin only; unknown or missing role fails closed
  const [rows, setRows] = useState<StaffRow[] | null>(null), [batches, setBatches] = useState<Batch[]>([]), [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<string | null>(null), [pick, setPick] = useState<'admin' | 'coach'>('coach'), [picked, setPicked] = useState<string[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [confirm, setConfirm] = useState<string | null>(null);
  const lock = useRef(false), { t } = useLook();
  const load = useCallback(async (): Promise<boolean> => {
    const r = await listStaff(client, academy); if (!r.ok) { setFailed(true); return false; }
    try {
      const b = loadBatches ? await loadBatches() : client ? await (async () => { const q = await (client as any).from('batches').select('id,name').eq('academy_id', academy).is('archived_at', null).order('name'); if (q.error) throw q.error; return (q.data ?? []) as Batch[]; })() : [];
      setBatches(b);
    } catch { setFailed(true); return false; }
    setRows(r.rows); setFailed(false); return true;
  }, [academy, client, loadBatches]);
  useEffect(() => { if (!allowed) return; setRows(null); setFailed(false); void load(); }, [allowed, load]);
  const manages = me === 'owner';
  async function run(fn: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice('');
    try { const r = await fn(); if (r.ok) { after?.(); setNotice((await load()) ? done : `${done} ${t('staff.list-not-refreshed-try-again')}`); } else setError(r.reason); } finally { lock.current = false; setBusy(false); }
  }
  const edit = (r: StaffRow) => { setConfirm(null); setError(''); setNotice(''); setPick(r.role); setPicked(r.batches.map(b => b.id).filter(id => batches.some(b => b.id === id))); setEditing(r.id); };
  const save = (id: string) => run(() => setStaffRole(client, id, { role: pick, batches: picked }, t), t('staff.role-changed'), () => setEditing(null));
  const remove = (id: string) => { setConfirm(null); return run(() => revokeStaff(client, id, t), t('staff.person-removed')); };
  const toggle = (id: string) => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  return { me, allowed, manages, rows, batches, failed, setFailed, editing, setEditing, pick, setPick, picked, busy, error, setError, notice, confirm, setConfirm, load, edit, save, remove, toggle };
}
export function StaffRolesCard(props: StaffRolesProps) {
  const { me, allowed, manages, rows, batches, failed, setFailed, editing, setEditing, pick, setPick, picked, busy, error, setError, notice, confirm, setConfirm, load, edit, save, remove, toggle } = useStaffRoles(props);
  if (!allowed || !me) return null;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Admin and coaches</Text>
    <Text style={s.small}>{manages ? 'An Admin can run the academy day to day but cannot add other Admins or hand over ownership. A Coach sees only the batches you choose, takes attendance and messages parents, and never sees fees.' : 'Only the owner manages staff.'}</Text>
    {failed ? <><Text style={s.err} accessibilityRole="alert">Staff could not be loaded.</Text><Btn label="Try again" soft onPress={() => { setFailed(false); void load(); }} /></> : rows === null ? <Text style={s.small}>Loading…</Text> : <>
      {rows.length === 0 ? <Text style={s.small}>No admins or coaches yet.</Text> : rows.map(r => <View key={r.id} style={s.row}>
        <Text style={s.bold}>{r.email} · {roleLabel(r.role)}</Text>
        <Text style={s.small}>{r.role === 'admin' ? 'All batches' : r.batches.map(b => b.name).join(', ') || 'No batches'} · added {day(r.granted_at)}</Text>
        {canGrant(me, r.role) && (confirm === r.id ? <View style={s.line}><Btn label={`Yes, remove ${r.email}`} disabled={busy} onPress={() => remove(r.id)} /><Btn label="Keep" soft onPress={() => setConfirm(null)} /></View>
          : editing === r.id ? <>
            <View style={s.line}><Pressable accessibilityRole="radio" accessibilityLabel="Role Admin" accessibilityState={{ checked: pick === 'admin' }} aria-checked={pick === 'admin'} onPress={() => setPick('admin')} {...({ onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => { if ((e.nativeEvent?.key ?? e.key) === ' ') { e.preventDefault?.(); setPick('admin'); } } } as object)} style={[s.chip, pick === 'admin' && s.chipOn]}><Text style={pick === 'admin' ? s.chipOnText : s.softText}>Admin</Text></Pressable>
              <Pressable accessibilityRole="radio" accessibilityLabel="Role Coach" accessibilityState={{ checked: pick === 'coach' }} aria-checked={pick === 'coach'} onPress={() => setPick('coach')} {...({ onKeyDown: (e: { key?: string; nativeEvent?: { key?: string }; preventDefault?: () => void }) => { if ((e.nativeEvent?.key ?? e.key) === ' ') { e.preventDefault?.(); setPick('coach'); } } } as object)} style={[s.chip, pick === 'coach' && s.chipOn]}><Text style={pick === 'coach' ? s.chipOnText : s.softText}>Coach</Text></Pressable></View>
            {pick === 'coach' && (batches.length === 0 ? <Text style={s.small}>Add a batch first; a coach needs at least one.</Text> : <View style={s.line}>{batches.map(b => <Pressable key={b.id} accessibilityRole="checkbox" accessibilityLabel={`Batch ${b.name}`} accessibilityState={{ checked: picked.includes(b.id) }} aria-checked={picked.includes(b.id)} onPress={() => toggle(b.id)} style={[s.chip, picked.includes(b.id) && s.chipOn]}><Text style={picked.includes(b.id) ? s.chipOnText : s.softText}>{b.name}</Text></Pressable>)}</View>)}
            <View style={s.line}><Btn label="Save role" disabled={busy} onPress={() => { void save(r.id); }} /><Btn label="Keep as it is" soft onPress={() => { setEditing(null); setError(''); }} /></View>
          </> : <View style={s.line}><Btn label={`Change ${r.email}`} soft disabled={busy} onPress={() => edit(r)} /><Btn label={`Remove ${r.email}`} soft disabled={busy} onPress={() => setConfirm(r.id)} /></View>)}
      </View>)}
      {manages && <>
      <Text style={s.small}>To add someone, create an invite link below and send it to them. They join as a coach; then you can change their role here.</Text>
      {!!error && <Text style={s.err} accessibilityRole="alert">{error}</Text>}
      {!!notice && <Text style={s.ok} accessibilityLiveRegion="polite">{notice}</Text>}
      </>}
    </>}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 10 }, title: { fontSize: 15.5, fontWeight: '700', color: c.white },
  small: { fontSize: 13, lineHeight: 20, color: c.muted }, bold: { fontSize: 13.5, fontWeight: '700', color: c.white }, err: { color: c.rose, fontSize: 13, lineHeight: 19 }, ok: { color: c.mint, fontSize: 13, lineHeight: 19 },
  row: { gap: 6, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 8 }, line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { backgroundColor: c.white, minHeight: 44, borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, btnText: { color: c.black, fontWeight: '800', fontSize: 13.5 },
  soft: { backgroundColor: c.raised }, softText: { color: c.white, fontWeight: '700', fontSize: 13 },
  chip: { minHeight: 40, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.raised, borderWidth: 1, borderColor: c.border }, chipOn: { backgroundColor: c.white }, chipOnText: { color: c.black, fontWeight: '800', fontSize: 13 },
});
