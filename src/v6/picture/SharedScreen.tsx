// V6-SCR-63, route `shr1`: a shared picture as the parent has it, and taking it back (V6.6-CHG-42, V6-R-87).
import React, { useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { appRole } from '../../auth/role';
import { v6Date } from '../../ui/v6/dates';
import { Btn, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner, Card, Quiet } from '../../ui/v6/parts';
import { PictureCard } from '../../ui/v6/PictureCard';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { useShell } from '../shell/context';
import { Page } from '../shell/Frame';
import type { Params } from '../shell/nav';
import { usePeople } from '../students/usePeople';
import { firstName, preview } from './model';
import { takeBack } from './service';
import { SharedImage, sharesChanged, useShares } from './shares';

export function SharedScreen({ params }: { params: Params }) {
  const { t, coach } = useLook(), { back, toast, record } = useShell(), timeZone = useAuth().academy?.timezone, owner = appRole(useAuth().academy) === 'Owner', { shares, failed, again } = useShares(), here = usePeople(), [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState(false);
  const share = params.share ? shares?.find(s => s.id === params.share) : shares?.[0], people = here.people;
  if (!owner) return <Page title={t('shr1.shared-picture')}><EmptyCard icon="📷" title={t('shr1.owners-only')} message={t('shr1.owners-only-message')} /></Page>;
  if (failed || here.failed) return <Page title={t('shr1.shared-picture')}><ErrorCard onRetry={() => { again(); here.reload(); }} /></Page>;
  if (!shares || !people) return <Page title={t('shr1.shared-picture')}><Loading /></Page>;
  if (!share) return <Page title={t('shr1.shared-picture')}>{params.share ? <EmptyCard icon="📷" title={t('shr1.gone')} message={t('shr1.gone-message')} /> : <EmptyCard icon="📷" title={t('shr1.nothing-yet')} message={t('shr1.nothing-yet-message')} action={t('shr1.record-a-moment')} onPress={() => record()} />}</Page>;
  const everyone = people.roster.students, child = everyone.find(k => k.id === share.student_id), className = people.roster.batches.find(b => b.id === share.batch_id)?.name ?? '';
  const take = async () => { if (busy) return; setBusy(true); setProblem(false); try { await takeBack(share.id); back(); toast(t('shr1.taken-back')); sharesChanged(); } catch { setProblem(true); setBusy(false); } };
  return <Page title={child ? t('shr1.what-one-sees', { name: firstName(child.name) }) : share.student_id ? t('picture.what-the-parent-sees') : t('shr1.what-parents-see')} sub={t('shr1.shared-on', { date: v6Date(share.shared_at, { timeZone, year: false }) })}>
    <PictureCard line={preview({ className, activity: share.activity_name, who: child ? [child] : [] }, coach.name, everyone)} caption={share.caption}><SharedImage share={share} /></PictureCard>
    <Quiet style={{ marginVertical: 12 }}>{child ? t('shr1.sent-to-one', { name: child.name }) : share.student_id ? t('shr1.sent-to-a-parent') : t('shr1.sent-to-class', { className })}</Quiet>
    {asking ? <Card top={0}><T weight={700}>{t('shr1.take-back-question')}</T><Quiet>{t('shr1.take-back-message')}</Quiet>{problem && <Banner>{t('shr1.not-taken-back')}</Banner>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}><Btn small title={t('shr1.take-back')} disabled={busy} onPress={() => { void take(); }} /><Btn small kind="main" title={t('shr1.leave-it')} disabled={busy} onPress={() => { setAsking(false); setProblem(false); }} /></View></Card>
      : <Btn kind="ghost" title={t('shr1.take-back')} onPress={() => setAsking(true)} />}
  </Page>;
}
