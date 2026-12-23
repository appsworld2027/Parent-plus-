// Connecting one parent (V6 "Invite with consent"): the coach checks the e-mail, shares a single-use invitation that says nothing about the child, and approves who asks.
// The rules are the server's own (issue_parent_link_invite, review_parent_connection_request); this is their V6 look, opened from the student's Parent card.
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { supabase } from '../../auth/client';
import { coachRequests, identityFailure, type CoachRequest } from '../../parent/identity';
import { inviteMessage } from '../../roster/families';
import { notifyConnected } from '../../roster/familiesService';
import { Btn, Chip, FieldBox } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { useShell } from '../shell/context';
import { Banner, Card, Quiet, Title } from '../../ui/v6/parts';
import { Sheet } from '../../ui/v6/Sheet';

export function ParentSheet({ visible, onClose, academy, child, held, onChanged }: { visible: boolean; onClose: () => void; academy: string; child: { id: string; name: string }; /** Updates that waited for this parent. */ held: number; onChanged: () => void }) {
  const { t, coach } = useLook(), { toast } = useShell(), auth = useAuth(), lock = useRef(false);
  const [asks, setAsks] = useState<CoachRequest[]>([]), [email, setEmail] = useState(''), [checked, setChecked] = useState(false), [sure, setSure] = useState<string[]>([]), [code, setCode] = useState(''), [busy, setBusy] = useState(false), [said, setSaid] = useState(''), [good, setGood] = useState(false);
  const load = async () => setAsks((await coachRequests(academy)).filter(r => r.student_id === child.id));
  useEffect(() => { if (visible) { setSaid(''); void load().catch(() => undefined); } }, [visible, child.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (job: () => Promise<void>) => { if (lock.current) return; lock.current = true; setBusy(true); setSaid(''); setGood(false); try { await job(); } catch (e) { setSaid(identityFailure(e)); } finally { lock.current = false; setBusy(false); } };
  const issue = () => run(async () => {
    const r = await supabase!.rpc('issue_parent_link_invite', { target_academy: academy, target_student: child.id, guardian_email: email.trim() });
    if (r.error) throw r.error; if (typeof r.data !== 'string' || !/^[0-9a-f]{64}$/.test(r.data)) throw new Error('Invite not confirmed');
    setCode(r.data); onChanged();
  });
  const share = () => run(async () => {
    if (Platform.OS === 'web') { await navigator.clipboard.writeText(inviteMessage(coach.name, auth.academy?.name ?? '', code, `${location.origin}/parent`)); setSaid(t('student.copied')); setGood(true); }
    else await Share.share({ message: inviteMessage(coach.name, auth.academy?.name ?? '', code) });
  });
  const answer = (r: CoachRequest, approve: boolean) => run(async () => {
    const done = await supabase!.rpc('review_parent_connection_request', { target_request: r.id, approve }); if (done.error) throw done.error;
    if (approve && typeof done.data === 'string') void notifyConnected(done.data);
    onChanged(); if (approve) { toast(held ? t('student.connected-and-delivered', { count: held }) : t('student.connected')); onClose(); } else { setSaid(t('student.refused')); await load(); }
  });
  return <Sheet visible={visible} title={t('student.connect-parent', { student: child.name })} onClose={() => { if (!busy) onClose(); }}>
    <Quiet style={{ marginTop: 6 }}>{t('student.invite-with-consent-we-never-message-without')}</Quiet>
    {asks.map(r => <Card key={r.id}><Title>{t('student.request-from', { parent: r.parent_name, email: r.guardian_email })}</Title><Quiet>{t('student.request-child', { child: r.child_name })}</Quiet>
      <Chip role="checkbox" title={t('student.request-check', { student: child.name })} on={sure.includes(r.id)} onPress={() => setSure(s => s.includes(r.id) ? s.filter(x => x !== r.id) : [...s, r.id])} />
      <Btn kind="main" title={t('student.approve-parent')} disabled={busy || !sure.includes(r.id)} onPress={() => { void answer(r, true); }} style={{ marginTop: 10 }} />
      <Btn title={t('student.refuse-parent')} disabled={busy} onPress={() => { void answer(r, false); }} style={{ marginTop: 10 }} /></Card>)}
    {!code ? <View style={{ marginTop: 14 }}>
      <FieldBox label={t('student.parent-email')} value={email} onChangeText={v => { setEmail(v); setChecked(false); }} editable={!busy} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" maxLength={320} />
      <View style={{ marginVertical: 10 }}><Chip role="checkbox" title={t('student.checked-with-parent')} on={checked} onPress={() => setChecked(v => !v)} /></View>
      <Btn kind="main" title={t('student.make-invitation')} disabled={busy || !checked || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())} onPress={() => { void issue(); }} /></View>
      : <View style={{ marginTop: 14 }}><Banner tone="good">{t('student.invitation-ready')}</Banner><Btn kind="main" title={t('student.copy-invitation')} disabled={busy} onPress={() => { void share(); }} /></View>}
    {!!said && <Banner tone={good ? 'good' : 'warn'}>{said}</Banner>}
  </Sheet>;
}
