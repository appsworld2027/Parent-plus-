// V6-XSC-50 Staff and roles, assistants, invite a coach, and V6-XSC-51 Confirm a coach change: one page, opened from Academy by the owner (D-04: only the owner manages staff).
// Who sees what, every request and every message is the earlier cards' (useStaffRoles, useChanges, useInviteCoach, useAssistants); the database is the real gate. Only the look is V6's.
import React, { createContext, useContext } from 'react';
import { View } from 'react-native';
import type { Academy } from '../../auth/AuthProvider';
import { describePatch, noticeFor } from '../../spaces/changes';
import { useChanges, type ConfirmChangesProps } from '../../spaces/ConfirmChangesCard';
import { useInviteCoach, type InviteCoachProps } from '../../spaces/InviteCoachCard';
import { useAssistants, type AssistantsProps } from '../../staff/AssistantsCard';
import { canGrant, roleLabel } from '../../staff/roles';
import { DEFAULT_ZONE, statusLabel } from '../../staff/rules';
import { useStaffRoles, type StaffRolesProps } from '../../staff/StaffRolesCard';
import { invitedService } from '../invited/service';
import { useUnsaved } from '../shell/context';
import { Btn, ErrorText, FieldBox, T } from '../../ui/v6/kit';
import { v6Date } from '../../ui/v6/dates';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet, SectionTitle, Together } from '../../ui/v6/parts';
import { CardTitle, Choice, SMALL } from './parts';

/** The academy's own days (QA-DEF-13523), whatever the phone is set to. */
const Zone = createContext(DEFAULT_ZONE);
function useDay() { const timeZone = useContext(Zone); return (iso: string) => v6Date(iso, { timeZone }); }
const gap = { marginTop: 12 }, near = { marginTop: 8 }, wrap = { marginTop: 10, rowGap: 14, columnGap: 10 };
const Small = (p: { title: string; label?: string; onPress: () => void; disabled?: boolean; kind?: 'accent' }) => <Btn small {...p} style={SMALL} />;
function Said({ error, notice }: { error?: string; notice?: string }) { const { c } = useLook(); return <>{!!error && <ErrorText size={13} message={error} style={near} />}{!!notice && <T accessibilityLiveRegion="polite" size={13} color={c.good} style={near}>{notice}</T>}</>; }
function Line({ children }: React.PropsWithChildren) { const { c } = useLook(); return <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line }}>{children}</View>; }
/** Not read yet, or not readable: the same two answers on every card. */
function Waiting({ failed, words, onRetry }: { failed: boolean; words: string; onRetry: () => void }) { const { t } = useLook(); return failed ? <><ErrorText size={13} message={words} style={near} /><Btn title={t('shell.try-again')} onPress={onRetry} style={gap} /></> : <Quiet style={near}>{t('staff.loading')}</Quiet>; }
/** The private link, shown once. */
function OnceLink({ link, copied, onCopy, onHide }: { link: string; copied: string; onCopy: () => void; onHide: () => void }) {
  const { t } = useLook();
  return <Line><FieldBox label={t('staff.invite-link')} showLabel={false} value={link} editable={false} selectTextOnFocus /><Together style={wrap}><Small kind="accent" title={t('staff.copy-link')} onPress={onCopy} /><Small title={t('staff.hide-link')} onPress={onHide} /></Together>
    {!!copied && <T accessibilityLiveRegion="polite" size={13} style={near}>{copied}</T>}</Line>;
}

export function AdminAndCoaches(props: StaffRolesProps) {
  const { t } = useLook(), day = useDay(), h = useStaffRoles(props), me = h.me;
  if (!h.allowed || !me) return null;
  return <Card>
    <CardTitle>{t('staff.roles-title')}</CardTitle>
    <Quiet style={{ marginTop: 4 }}>{t(h.manages ? 'staff.roles-about' : 'staff.owner-only')}</Quiet>
    {h.failed || h.rows === null ? <Waiting failed={h.failed} words={t('staff.roles-not-loaded')} onRetry={() => { h.setFailed(false); void h.load(); }} /> : <>
      {h.rows.length === 0 ? <Quiet style={near}>{t('staff.roles-none')}</Quiet> : h.rows.map(r => <Line key={r.id}>
        <T weight={700}>{r.email} · {roleLabel(r.role, t)}</T>
        <Quiet>{t('staff.role-line', { batches: r.role === 'admin' ? t('staff.all-batches') : r.batches.map(b => b.name).join(', ') || t('staff.no-batches'), day: day(r.granted_at) })}</Quiet>
        {canGrant(me, r.role) && (h.confirm === r.id ? <Together style={wrap}><Small title={t('staff.remove-yes', { email: r.email })} disabled={h.busy} onPress={() => { void h.remove(r.id); }} /><Small title={t('staff.keep')} onPress={() => h.setConfirm(null)} /></Together>
          : h.editing === r.id ? <>
            <Together style={wrap}>{(['admin', 'coach'] as const).map(k => <Choice key={k} role="radio" label={t(`staff.role-${k}`)} title={t(`staff.${k}`)} on={h.pick === k} onPress={() => h.setPick(k)} />)}</Together>
            {h.pick === 'coach' && (h.batches.length === 0 ? <Quiet style={near}>{t('staff.coach-needs-batch')}</Quiet> : <Together style={wrap}>{h.batches.map(b => <Choice key={b.id} role="checkbox" label={t('staff.batch', { name: b.name })} title={b.name} on={h.picked.includes(b.id)} onPress={() => h.toggle(b.id)} />)}</Together>)}
            <Together style={wrap}><Small kind="accent" title={t('staff.save-role')} disabled={h.busy} onPress={() => { void h.save(r.id); }} /><Small title={t('staff.keep-as-it-is')} onPress={() => { h.setEditing(null); h.setError(''); }} /></Together>
          </> : <Together style={wrap}><Small title={t('staff.change', { email: r.email })} disabled={h.busy} onPress={() => h.edit(r)} /><Small title={t('staff.remove', { email: r.email })} disabled={h.busy} onPress={() => h.setConfirm(r.id)} /></Together>)}
      </Line>)}
      {h.manages && <><Quiet style={gap}>{t('staff.add-by-link')}</Quiet><Said error={h.error} notice={h.notice} /></>}
    </>}
  </Card>;
}
export function ConfirmChanges(props: ConfirmChangesProps) {
  const { t } = useLook(), h = useChanges(props), { side, hideWhenEmpty = false } = props;
  if (hideWhenEmpty && (h.failed || h.rows === null || h.mine.length === 0)) return null;
  return <Card>
    <CardTitle>{t(h.owner ? 'changes.title' : 'changes.yours')}</CardTitle>
    {h.owner && <Quiet style={{ marginTop: 4 }}>{t('changes.about')}</Quiet>}
    {h.failed || h.rows === null ? <Waiting failed={h.failed} words={t('changes.not-loaded')} onRetry={() => { h.setFailed(false); void h.load(); }} /> : <>
      <Said error={h.err} notice={h.msg} />
      {h.mine.length === 0 && <Quiet style={near}>{t(h.owner ? 'changes.none' : 'changes.none-yours')}</Quiet>}
      {h.open.map(x => { const what = describePatch(x.entity, x.patch, t); return <Line key={x.id}>
        <T weight={700}>{h.owner ? t('changes.wants', { name: x.proposerName || t('changes.a-coach'), what }) : t('changes.you-asked', { what })}</T><Quiet>{noticeFor(x, side, h.at, t).text}</Quiet>
        {h.owner && <Together style={wrap}><Small kind="accent" title={t('changes.confirm')} label={t('changes.confirm-what', { what })} disabled={h.busy} onPress={() => { void h.decide(x, true); }} /><Small title={t('changes.decline')} label={t('changes.decline-what', { what })} disabled={h.busy} onPress={() => { void h.decide(x, false); }} /></Together>}
      </Line>; })}
      {h.closed.map(x => <Line key={x.id}><T weight={700}>{h.owner ? `${x.proposerName || t('changes.a-coach')}: ` : ''}{describePatch(x.entity, x.patch, t)}</T><Quiet>{noticeFor(x, side, h.at, t).text}</Quiet></Line>)}
    </>}
  </Card>;
}
export function InviteCoach(props: InviteCoachProps) {
  const { t } = useLook(), day = useDay(), h = useInviteCoach(props); useUnsaved(!!(h.name.trim() || h.phone.trim() || h.email.trim())); // the link's details are kept nowhere until it is made
  return <Card>
    <CardTitle>{t('staff.coach-title')}</CardTitle>
    <Quiet style={{ marginTop: 4 }}>{t('staff.coach-about')}</Quiet>
    {h.failed || h.rows === null ? <Waiting failed={h.failed} words={t('staff.invites-not-loaded')} onRetry={() => { h.setFailed(false); void h.load(); }} /> : <>
      <View style={{ marginTop: 10, gap: 10 }}>
        <FieldBox label={t('staff.coach-name')} showLabel={false} value={h.name} onChangeText={h.setName} maxLength={100} placeholder={t('staff.coach-name-hint')} />
        <FieldBox label={t('staff.coach-phone')} showLabel={false} value={h.phone} onChangeText={h.setPhone} maxLength={30} keyboardType="phone-pad" placeholder={t('staff.coach-phone-hint')} />
        <View><Quiet>{t('staff.coach-email-hint')}</Quiet><FieldBox label={t('staff.coach-email')} showLabel={false} value={h.email} onChangeText={h.setEmail} autoCapitalize="none" keyboardType="email-address" /></View>
      </View>
      {h.batches.length === 0 ? <Quiet style={near}>{t('staff.no-classes-yet')}</Quiet> : <><Quiet style={near}>{t('staff.class-optional')}</Quiet><View role="radiogroup" aria-label={t('staff.class-optional')}><Together style={wrap}><Choice role="radio" label={t('staff.no-class-yet')} title={t('staff.no-class-yet')} on={h.cls === null} onPress={() => h.setCls(null)} />{h.batches.map(b => <Choice key={b.id} role="radio" label={t('staff.class', { name: b.name })} title={b.name} on={h.cls === b.id} onPress={() => h.setCls(b.id)} />)}</Together></View></>}
      {h.asked.map(q => <Line key={q.id}><T weight={700}>{t('staff.asked-role', { name: q.name })}</T>
        <Together style={wrap}><Small title={t('staff.done')} label={t('staff.done-with', { name: q.name })} onPress={() => { void invitedService.roleRequestSeen(h.client, q.id).then(ok => { if (ok) h.setAsked(x => x.filter(y => y.id !== q.id)); }); }} /></Together></Line>)}
      <Said error={h.error} notice={h.notice} />
      <Btn kind="main" title={t('staff.create-link')} disabled={h.busy} onPress={() => { void h.create(); }} style={gap} />
      {!!h.link && <OnceLink link={h.link} copied={h.copied} onCopy={() => { void h.copy(h.link).then(ok => h.setCopied(t(ok ? 'staff.copied' : 'staff.not-copied'))); }} onHide={() => { h.setLink(''); h.setCopied(''); }} />}
      {h.rows.length === 0 ? <Quiet style={near}>{t('staff.no-invites')}</Quiet> : h.rows.map((i, n) => <Line key={i.id}>
        <T weight={700}>{i.name || t('staff.coach')} · {t(`staff.invite-${i.status}`)}</T>
        <Quiet>{i.className ?? t('staff.no-class-yet')}{i.email ? ` · ${t('staff.for-email', { email: i.email })}` : ''} · {i.status === 'pending' ? t('staff.works-until', { day: day(i.expiresAt) }) : t('staff.created', { day: day(i.createdAt) })}</Quiet>
        {i.status === 'pending' && <CancelInvite n={n + 1} asking={h.confirm === i.id} busy={h.busy} onAsk={() => h.setConfirm(i.id)} onYes={() => { void h.cancel(i.id); }} onNo={() => h.setConfirm(null)} />}
      </Line>)}
    </>}
  </Card>;
}
function CancelInvite({ n, asking, busy, onAsk, onYes, onNo }: { n: number; asking: boolean; busy: boolean; onAsk: () => void; onYes: () => void; onNo: () => void }) {
  const { t } = useLook();
  return <Together style={wrap}>{asking ? <><Small title={t('staff.cancel-yes', { n })} disabled={busy} onPress={onYes} /><Small title={t('staff.keep-invite')} onPress={onNo} /></> : <Small title={t('staff.cancel-invite', { n })} disabled={busy} onPress={onAsk} />}</Together>;
}
export function Assistants(props: AssistantsProps) {
  const { t } = useLook(), day = useDay(), h = useAssistants(props), names = (b: { name: string }[]) => b.map(x => x.name).join(', ') || t('staff.no-batches');
  return <Card>
    <CardTitle>{t('staff.assistants-title')}</CardTitle>
    <Quiet style={{ marginTop: 4 }}>{t('staff.assistants-about')}</Quiet>
    {h.failed || h.rows === null ? <Waiting failed={h.failed} words={t('staff.assistants-not-loaded')} onRetry={() => { h.setFailed(false); void h.load(); }} /> : <>
      {h.rows.length === 0 ? <Quiet style={near}>{t('staff.assistants-none')}</Quiet> : h.rows.map(r => <Line key={r.id}>
        <T weight={700}>{r.email} · {statusLabel(r.status, t)}</T>
        <Quiet>{names(r.batches)} · {r.status === 'removed' ? t('staff.removed-on', { day: day(r.revoked_at ?? r.expires_at) }) : t('staff.access-until', { day: day(r.expires_at) })}</Quiet>
        {r.status !== 'removed' && <Together style={wrap}>{h.confirm === r.id ? <><Small title={t('staff.remove-yes', { email: r.email })} disabled={h.busy} onPress={() => { void h.remove(r.id); }} /><Small title={t('staff.keep')} onPress={() => h.setConfirm(null)} /></> : <Small title={t('staff.remove', { email: r.email })} disabled={h.busy} onPress={() => h.setConfirm(r.id)} />}</Together>}
      </Line>)}
      <T weight={700} style={gap}>{t('staff.assistant-invite')}</T>
      {h.batches.length === 0 ? <Quiet style={near}>{t('staff.assistant-needs-batch')}</Quiet> : <Together style={wrap}>{h.batches.map(b => <Choice key={b.id} role="checkbox" label={t('staff.batch', { name: b.name })} title={b.name} on={h.picked.includes(b.id)} onPress={() => h.toggle(b.id)} />)}</Together>}
      <View style={gap}><FieldBox label={t('staff.access-days')} value={h.days} onChangeText={h.setDays} keyboardType="number-pad" /></View>
      <Said error={h.error !== h.inviteError ? h.error : ''} notice={h.notice} />
      <Quiet style={near}>{t('staff.assistant-link-about')}</Quiet>
      <Said error={h.inviteError} />
      <Btn kind="main" title={t('staff.create-link')} disabled={h.busy} onPress={() => { void h.makeInvite(); }} style={gap} />
      {!!h.link && <OnceLink link={h.link} copied={h.copied} onCopy={() => { void h.doCopy(); }} onHide={() => { h.setLink(''); h.setCopied(''); }} />}
      {h.invites.map((i, n) => <Line key={i.id}>
        <T weight={700}>{t(`staff.invite-${i.status}`)} · {names(i.batches)}</T>
        <Quiet>{i.status === 'pending' ? t('staff.works-until', { day: day(i.expires_at) }) : t('staff.created', { day: day(i.created_at) })} · {t('staff.access-days-after', { days: i.valid_days })}</Quiet>
        {i.status === 'pending' && <CancelInvite n={n + 1} asking={h.confirmInv === i.id} busy={h.busy} onAsk={() => h.setConfirmInv(i.id)} onYes={() => { void h.cancelInvite(i.id); }} onNo={() => h.setConfirmInv(null)} />}
      </Line>)}
    </>}
  </Card>;
}
type Props = { academy: (Pick<Academy, 'id' | 'role'> & Partial<Pick<Academy, 'timezone'>>) | null; client?: AssistantsProps['client']; loadBatches?: StaffRolesProps['loadBatches'] };
export function Staff({ academy, client, loadBatches }: Props) {
  const { t } = useLook(), asks = client !== undefined ? { client } : {}, lists = loadBatches ? { loadBatches } : {};
  return <View><SectionTitle top={6}>{t('staff.title')}</SectionTitle>
    {!academy ? <Quiet>{t('staff.sign-in')}</Quiet> : academy.role === 'owner' ? <Zone.Provider value={academy.timezone ?? DEFAULT_ZONE}>
      <AdminAndCoaches role={academy.role} academy={academy.id} {...asks} {...lists} />
      <ConfirmChanges academy={academy.id} side="owner" {...asks} /><InviteCoach academy={academy.id} {...asks} {...lists} /><Assistants academy={academy.id} {...asks} {...lists} />
    </Zone.Provider> : <Quiet>{t('staff.owner-only')}</Quiet>}</View>;
}
