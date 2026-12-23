// V6-XSC-39 Your data, opened from Settings, Privacy: the coach's own file, a closure request that only records, and the full backup.
// Every read, check and message is the earlier cards' (useDataRequests, useAccountData); only the look is V6's.
import React from 'react';
import { View } from 'react-native';
import { useAccountData } from '../../account/AccountDataCard';
import { statusLabel } from '../../settings/dataRequests';
import { useDataRequests, type DataRequestsProps } from '../../settings/useDataRequests';
import { Btn, ErrorText, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet } from '../../ui/v6/parts';
import { CardTitle, Outcome } from './parts';

const gap = { marginTop: 12 };
export function DataRequests(props: DataRequestsProps) {
  const { t } = useLook(), d = useDataRequests(props);
  return <Card>
    <CardTitle>{t('yourdata.title')}</CardTitle>
    <Quiet style={{ marginTop: 4 }}>{t('yourdata.about')}</Quiet>
    {!!d.msg && <Outcome>{d.msg}</Outcome>}{!!d.err && <ErrorText message={d.err} size={13} style={{ marginTop: 8 }} />}
    <Btn kind="main" title={t('yourdata.download')} disabled={d.busy} onPress={() => { void d.download(); }} style={gap} />
    {d.closing ? <T weight={700} style={gap}>{t('yourdata.closure-status', { status: statusLabel(d.closureStatus, t) })}</T>
      : d.confirm ? <View><Quiet style={gap}>{t('yourdata.closure-note')}</Quiet><Btn title={t('yourdata.confirm-closure')} disabled={d.busy} onPress={() => { void d.close(); }} style={gap} /><Btn kind="ghost" title={t('yourdata.cancel')} onPress={() => d.setConfirm(false)} style={gap} /></View>
      : <Btn title={t('yourdata.request-closure')} disabled={d.busy || d.open === null} onPress={() => d.setConfirm(true)} style={gap} />}
  </Card>;
}
export function FullBackup(props: Parameters<typeof useAccountData>[0]) {
  const { t } = useLook(), d = useAccountData(props);
  return <Card>
    <CardTitle>{t('yourdata.backup-title')}</CardTitle>
    <Quiet style={{ marginTop: 4 }}>{t('yourdata.backup-about')}</Quiet>
    <Btn title={t('yourdata.export')} disabled={d.busy} onPress={() => { void d.exportData(); }} style={gap} />
    {!!d.msg && <Outcome>{d.msg}</Outcome>}{!!d.err && <ErrorText message={d.err} size={13} style={{ marginTop: 8 }} />}
  </Card>;
}
