// V6-XSC-28: who is connected, updates that wait, and the families still to invite. Looks only: src/roster/useFamilies.ts reads and disconnects, src/roster/families.ts counts and words.
// Inviting and approving a parent is on the student's own V6 screen; a connected family opens here, with what that parent sees and Disconnect.
import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useAuth } from '../../auth/AuthProvider';
import { batchConnections, batchNameFor, familyStatusLabel, heldLine, heldNote, notConnected, parentPreview, summarizeFamilies, summaryLine, type BatchMembership, type FamilyRow } from '../../roster/families';
import { useFamilies, useFamilyInvite, useFamilyList, useParentPreview } from '../../roster/useFamilies';
import { Btn, T } from '../../ui/v6/kit';
import { v6Date } from '../../ui/v6/dates';
import { useLook } from '../../ui/v6/look';
import { Card, Initial, Label, ListRow, Quiet, SectionTitle, Title } from '../../ui/v6/parts';
import { Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { can } from './can';
import { Alert, Framed, Tag } from './studentParts';

const now = () => new Date();
export function Families({ onBack }: { onBack: () => void }) {
  const { t } = useLook(), { academy } = useAuth();
  if (!academy || !can.families(academy)) return <Framed testID="v6-families" title={t('families.families-connected')} onBack={onBack}><Alert>{t('classes.not-allowed')}</Alert></Framed>;
  return <Connected key={academy.id} academy={academy} onBack={onBack} />;
}
function Connected({ academy, onBack }: { academy: { id: string; name: string; role?: unknown }; onBack: () => void }) {
  const { t } = useLook(), connects = can.connectFamily(academy), shell = useShell(), f = useFamilies(academy.id), { row, setRow } = f, here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  if (row) return <Framed testID="v6-families" title={row.student_name} sub={familyStatusLabel(row.status, t)} onBack={() => setRow(null)}>
    <Family row={row} connects={connects} onDone={() => { setRow(null); f.setKey(k => k + 1); }} />
    <Preview academy={academy.id} row={row} className={batchNameFor(row.student_id, f.membership) ?? academy.name} />
  </Framed>;
  const show = (found: FamilyRow) => { if (!here.current) return; if (found.status === 'connected') setRow(found); else shell.go('student', { student: found.student_id, to: 'parent' }); };
  return <Framed testID="v6-families" title={t('families.families-connected')} sub={t('families.only-inside')} onBack={onBack}>
    {!!f.error && <Alert>{f.error}</Alert>}
    <List key={f.key} academy={academy.id} membership={f.membership} connects={connects} opens={can.parentPreview(academy)} onOpen={id => { void f.open(id, show); }} />
  </Framed>;
}
/** `connects`: may invite. `opens`: may see what a connected parent sees. Without it a row only tells. */
function List({ academy, membership, connects, opens, onOpen }: { academy: string; membership?: BatchMembership; connects: boolean; opens: boolean; onOpen: (student: string) => void }) {
  const { t, c } = useLook(), { rows, error, load } = useFamilyList(academy);
  if (error) return <><Alert>{error}</Alert><Btn title={t('shell.try-again')} onPress={() => { void load(); }} /></>;
  if (!rows) return <><Quiet style={{ marginTop: 11 }}>{t('families.loading')}</Quiet><Loading /></>;
  const sum = summarizeFamilies(rows), todo = notConnected(rows), connected = rows.filter(r => r.status === 'connected').sort((a, b) => a.student_name.localeCompare(b.student_name));
  const go = (words: string) => <T weight={700} color={c.main}>{words}</T>;
  return <>
    <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}><Ring connected={sum.connected} total={sum.total} /><View style={{ flex: 1 }}><Title>{summaryLine(sum, t)}</Title><Quiet style={{ marginTop: 3 }}>{heldLine(sum, t)}</Quiet></View></View></Card>
    {membership && batchConnections(rows, membership).map(b => <View key={b.batch_id} accessible accessibilityLabel={`${b.name}: ${t('families.of-total-connected', { connected: b.connected, total: b.total })}`}>
      <ListRow title={b.name} sub={t('families.of-total-connected', { connected: b.connected, total: b.total })} right={<Tag label={`${b.percent}%`} tone={!b.total ? 'plain' : b.connected === b.total ? 'good' : 'warn'} />} /></View>)}
    <SectionTitle>{t('families.not-connected-yet')}</SectionTitle>
    {!todo.length && <Quiet>{t('families.everyone')}</Quiet>}
    {todo.map(r => { const status = familyStatusLabel(r.status, t), held = r.held_count > 0;
      return <ListRow key={r.student_id} lead={<Initial name={r.student_name} />} title={r.student_name} sub={held ? `${t('families.status-held', { status, count: r.held_count })}\n${heldNote(r.held_count, r.oldest_held_expires_at, now(), t)}` : status}
        right={connects && go(t('families.invite'))} label={t('families.invite-family', { student: r.student_name })} onPress={connects ? () => onOpen(r.student_id) : undefined} />; })}
    {connected.length > 0 && <SectionTitle>{t('families.connected')}</SectionTitle>}
    {connected.map(r => <ListRow key={r.student_id} lead={<Initial name={r.student_name} />} title={r.student_name} sub={familyStatusLabel(r.status, t)} right={opens && go(t('families.open'))} label={t('families.open-family', { student: r.student_name })} onPress={opens ? () => onOpen(r.student_id) : undefined} />)}
  </>;
}
/** How many are connected, as a part of the whole ring. */
function Ring({ connected, total }: { connected: number; total: number }) {
  const { t, c } = useLook(), r = 35, round = 2 * Math.PI * r, part = total ? Math.min(1, connected / total) * round : 0;
  return <View accessible accessibilityLabel={t('families.of-total', { connected, total })} style={{ width: 78, height: 78, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={78} height={78} viewBox="0 0 78 78" style={StyleSheet.absoluteFill}><Circle cx={39} cy={39} r={r} fill="none" stroke={c.ringTrack} strokeWidth={8} />
      {part > 0 && <Circle testID="families-ring-arc" data-testid="families-ring-arc" cx={39} cy={39} r={r} fill="none" stroke={c.main} strokeWidth={8} strokeDasharray={`${part.toFixed(2)} ${(round - part).toFixed(2)}`} transform="rotate(-90 39 39)" />}</Svg>
    <T size={15} weight={800}>{`${connected}/${total}`}</T></View>;
}
function Family({ row, connects, onDone }: { row: FamilyRow; connects: boolean; onDone: () => void }) {
  const { t } = useLook(), f = useFamilyInvite({ row, onDone, now });
  return <>
    {!!f.note && <Quiet style={{ marginTop: 8 }}>{f.note}</Quiet>}
    {connects && !!row.link_id && !f.confirm && <Btn title={t('families.disconnect-parent')} disabled={f.busy} onPress={() => f.setConfirm(true)} style={{ marginTop: 11 }} />}
    {f.confirm && <Card><Alert>{t('families.disconnect-means')}</Alert>
      <Btn kind="main" title={t('families.disconnect-now')} disabled={f.busy} onPress={() => { void f.disconnect(); }} style={{ marginTop: 6 }} />
      <Btn title={t('families.keep-connected')} disabled={f.busy} onPress={() => { f.setConfirm(false); f.setError(''); }} style={{ marginTop: 10 }} /></Card>}
    {!!f.error && <Alert>{f.error}</Alert>}
  </>;
}
/** What this parent sees: only this child's delivered updates. */
function Preview({ academy, row, className }: { academy: string; row: FamilyRow; className: string }) {
  const { t, c } = useLook(), { updates, error, load } = useParentPreview(academy, row);
  if (error) return <><Alert>{error}</Alert><Btn title={t('shell.try-again')} onPress={() => { void load(); }} /></>;
  if (!updates) return <Card><Quiet>{t('families.loading')}</Quiet></Card>;
  const p = parentPreview({ status: row.status, childName: row.student_name, className, held: row.held_count, delivered: updates }, t);
  if (!p.connected) return null;
  return <Card><Label>{p.banner}</Label><Title style={{ marginTop: 4 }}>{p.heading}</Title>
    {!!p.empty && <Quiet style={{ marginTop: 8 }}>{p.empty}</Quiet>}
    {p.updates.map(u => <View key={u.id} style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.line }}><Quiet size={12}>{v6Date(u.date)}</Quiet><T>{u.text}</T></View>)}
    <Quiet size={12} style={{ marginTop: 12 }}>{p.footer}</Quiet></Card>;
}
